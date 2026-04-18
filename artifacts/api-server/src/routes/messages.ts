import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, chatMessagesTable, incidentsTable, attendanceTable, staffTable } from "@workspace/db";
import { CreateMessageBody, ListMessagesQueryParams } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

router.get("/messages", async (req, res): Promise<void> => {
  const queryParams = ListMessagesQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }
  const messages = queryParams.data.isParsed != null
    ? await db.select().from(chatMessagesTable).where(eq(chatMessagesTable.isParsed, queryParams.data.isParsed)).orderBy(chatMessagesTable.timestamp)
    : await db.select().from(chatMessagesTable).orderBy(chatMessagesTable.timestamp);
  res.json(messages);
});

router.post("/messages", async (req, res): Promise<void> => {
  const parsed = CreateMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [msg] = await db.insert(chatMessagesTable).values({
    senderName: parsed.data.senderName,
    senderRole: parsed.data.senderRole ?? null,
    content: parsed.data.content,
    isParsed: false,
    messageType: null,
  }).returning();
  res.status(201).json(msg);
});

router.post("/messages/process", async (req, res): Promise<void> => {
  const unparsed = await db.select().from(chatMessagesTable).where(eq(chatMessagesTable.isParsed, false));
  if (unparsed.length === 0) {
    res.json({ processed: 0, attendanceExtracted: 0, incidentsCreated: 0, summary: "Нет новых сообщений для обработки" });
    return;
  }
  const messagesText = unparsed.map(m => `[${m.senderName}]: ${m.content}`).join("\n");
  const today = new Date().toISOString().split("T")[0];
  const allStaff = await db.select().from(staffTable);
  const zavxozStaff = allStaff.find(s => s.role.toLowerCase().includes("завхоз") || s.role.toLowerCase().includes("зав"));
  const prompt = `Ты AI-ассистент директора школы. Проанализируй следующие сообщения из рабочего чата учителей.

Сообщения:
${messagesText}

Сделай следующее:
1. Найди сообщения о посещаемости (например "1А - 25 детей, 2 болеют", "2Б присутствует 22, отсутствует 3")
2. Найди сообщения об инцидентах (поломки, проблемы, аварии и т.д.)

Ответь в JSON формате:
{
  "attendance": [{"className": "1А", "present": 25, "absent": 2, "total": 27, "submittedBy": "имя учителя"}],
  "incidents": [{"description": "описание инцидента", "location": "место", "messageText": "исходное сообщение"}],
  "attendanceMessages": [индексы сообщений о посещаемости начиная с 0],
  "incidentMessages": [индексы сообщений об инцидентах начиная с 0]
}`;

  let attendanceExtracted = 0;
  let incidentsCreated = 0;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });
    const content = completion.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content) as {
      attendance?: Array<{ className: string; present: number; absent: number; total: number; submittedBy: string }>;
      incidents?: Array<{ description: string; location?: string; messageText?: string }>;
      attendanceMessages?: number[];
      incidentMessages?: number[];
    };

    if (parsed.attendance) {
      for (const att of parsed.attendance) {
        await db.insert(attendanceTable).values({
          date: today,
          className: att.className,
          present: att.present,
          absent: att.absent,
          total: att.total || att.present + att.absent,
          submittedBy: att.submittedBy,
        }).onConflictDoNothing();
        attendanceExtracted++;
      }
    }

    if (parsed.incidents) {
      for (const inc of parsed.incidents) {
        await db.insert(incidentsTable).values({
          description: inc.description,
          location: inc.location ?? null,
          assignedToId: zavxozStaff?.id ?? null,
          status: "open",
          detectedFrom: inc.messageText ?? null,
        });
        incidentsCreated++;
      }
    }

    for (const msg of unparsed) {
      await db.update(chatMessagesTable).set({ isParsed: true }).where(eq(chatMessagesTable.id, msg.id));
    }

    const summaryParts = [];
    if (attendanceExtracted > 0) summaryParts.push(`Посещаемость: ${attendanceExtracted} классов`);
    if (incidentsCreated > 0) summaryParts.push(`Инциденты: ${incidentsCreated} задач создано`);
    const summary = summaryParts.length > 0 ? summaryParts.join(", ") : "Ничего существенного не найдено";

    res.json({ processed: unparsed.length, attendanceExtracted, incidentsCreated, summary });
  } catch (err) {
    req.log.error({ err }, "Error processing messages with AI");
    res.status(500).json({ error: "AI processing failed" });
  }
});

export default router;
