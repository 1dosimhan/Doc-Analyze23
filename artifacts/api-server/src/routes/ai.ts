import { Router, type IRouter } from "express";
import { eq, ne, and } from "drizzle-orm";
import { db, staffTable, scheduleTable, tasksTable } from "@workspace/db";
import {
  AiParseAttendanceBody,
  AiVoiceToTasksBody,
  AiFindSubstitutionBody,
  AiTranslateOrderBody,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

router.post("/ai/parse-attendance", async (req, res): Promise<void> => {
  const parsed = AiParseAttendanceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const messagesText = parsed.data.messages.join("\n");
  const prompt = `Извлеки данные о посещаемости из следующих сообщений. Формат: JSON с полями records (массив объектов {className, present, absent, rawMessage}).

Сообщения:
${messagesText}

Примеры форматов: "1А - 25 детей, 2 болеют", "2Б: 22/3", "Класс 3В присутствует 20 отсутствует 5"
Ответь ТОЛЬКО JSON: {"records": [...]}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });
    const content = completion.choices[0]?.message?.content ?? "{}";
    const data = JSON.parse(content) as { records?: Array<{ className: string; present: number; absent: number; rawMessage: string }> };
    const records = data.records ?? [];
    const totalPresent = records.reduce((s, r) => s + r.present, 0);
    const totalAbsent = records.reduce((s, r) => s + r.absent, 0);
    res.json({
      records,
      totalPresent,
      totalAbsent,
      summary: `Обработано ${records.length} классов. Всего присутствует: ${totalPresent}, отсутствует: ${totalAbsent}`,
    });
  } catch (err) {
    req.log.error({ err }, "AI parse attendance error");
    res.status(500).json({ error: "AI processing failed" });
  }
});

router.post("/ai/voice-to-tasks", async (req, res): Promise<void> => {
  const parsed = AiVoiceToTasksBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const allStaff = await db.select().from(staffTable);
  const staffList = allStaff.map(s => `- ${s.name} (${s.role})`).join("\n");
  const prompt = `Ты AI-ассистент директора школы. Директор дал следующую голосовую команду. Разбей её на отдельные задачи для конкретных сотрудников.

Команда директора: "${parsed.data.text}"

Список сотрудников:
${staffList}

Ответь в JSON формате:
{
  "tasks": [
    {
      "title": "краткое название задачи",
      "description": "подробное описание",
      "assigneeName": "имя сотрудника или null если не указан",
      "dueDate": "YYYY-MM-DD или null"
    }
  ],
  "summary": "краткое резюме что было поручено"
}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });
    const content = completion.choices[0]?.message?.content ?? "{}";
    const data = JSON.parse(content) as {
      tasks?: Array<{ title: string; description?: string; assigneeName?: string; dueDate?: string }>;
      summary?: string;
    };
    const tasks = (data.tasks ?? []).map(task => {
      const staffMember = task.assigneeName
        ? allStaff.find(s => s.name.toLowerCase().includes(task.assigneeName!.toLowerCase()) || task.assigneeName!.toLowerCase().includes(s.name.toLowerCase().split(" ")[0]))
        : null;
      return {
        title: task.title,
        description: task.description ?? null,
        assigneeName: task.assigneeName ?? null,
        assignedToId: staffMember?.id ?? null,
        dueDate: task.dueDate ?? null,
      };
    });
    res.json({ tasks, summary: data.summary ?? "" });
  } catch (err) {
    req.log.error({ err }, "AI voice-to-tasks error");
    res.status(500).json({ error: "AI processing failed" });
  }
});

router.post("/ai/find-substitution", async (req, res): Promise<void> => {
  const parsed = AiFindSubstitutionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const absentDate = parsed.data.date;
  const dateObj = new Date(absentDate);
  const dayOfWeek = dateObj.getDay() === 0 ? 7 : dateObj.getDay();

  const [absentTeacher] = await db.select().from(staffTable).where(eq(staffTable.id, parsed.data.absentTeacherId));
  if (!absentTeacher) {
    res.status(404).json({ error: "Teacher not found" });
    return;
  }

  const affectedSlots = await db.select().from(scheduleTable).where(
    and(eq(scheduleTable.teacherId, parsed.data.absentTeacherId), eq(scheduleTable.dayOfWeek, dayOfWeek))
  );

  const allStaff = await db.select().from(staffTable).where(
    and(ne(staffTable.id, parsed.data.absentTeacherId), eq(staffTable.isAvailable, true))
  );

  const busyTeacherIds = new Set<number>();
  const allSlotsForDay = await db.select().from(scheduleTable).where(eq(scheduleTable.dayOfWeek, dayOfWeek));
  for (const slot of allSlotsForDay) {
    if (slot.period && affectedSlots.some(a => a.period === slot.period)) {
      busyTeacherIds.add(slot.teacherId);
    }
  }

  const availableSubstitutes = allStaff.filter(s => !busyTeacherIds.has(s.id));
  const substitute = availableSubstitutes[0] ?? allStaff[0];

  if (!substitute) {
    res.status(404).json({ error: "No available substitute found" });
    return;
  }

  for (const slot of affectedSlots) {
    await db.update(scheduleTable).set({ substituteTeacherId: substitute.id }).where(eq(scheduleTable.id, slot.id));
  }

  await db.update(staffTable).set({ isAvailable: false }).where(eq(staffTable.id, parsed.data.absentTeacherId));

  const classNames = [...new Set(affectedSlots.map(s => s.className))].join(", ");
  const periods = affectedSlots.map(s => s.period).join(", ");
  const notificationMessage = `Уважаем${substitute.name.endsWith("а") ? "ая" : "ый"} ${substitute.name}! Сегодня ${absentDate} вы замещаете учителя ${absentTeacher.name} в классах: ${classNames}. Уроки: ${periods}. Пожалуйста, подтвердите получение.`;

  res.json({
    substituteTeacher: substitute,
    affectedSlots,
    notificationMessage,
    summary: `Замена оформлена: ${substitute.name} заменяет ${absentTeacher.name} на ${affectedSlots.length} уроков (классы: ${classNames})`,
  });
});

router.post("/ai/translate-order", async (req, res): Promise<void> => {
  const parsed = AiTranslateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const prompt = `Ты помощник директора школы. Переведи следующий официальный приказ на понятный язык для учителей.

${parsed.data.orderNumber ? `Приказ ${parsed.data.orderNumber}:` : "Текст приказа:"}
${parsed.data.orderText}

Создай:
1. Краткое название (1 строка)
2. Чек-лист пунктов (простым языком, без юридических терминов)
3. Краткое резюме (2-3 предложения)
4. Ключевые сроки (если есть)

Ответь в JSON:
{
  "title": "название",
  "checklist": ["пункт 1", "пункт 2", ...],
  "summary": "резюме",
  "keyDeadlines": ["срок 1", ...]
}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });
    const content = completion.choices[0]?.message?.content ?? "{}";
    const data = JSON.parse(content) as {
      title?: string;
      checklist?: string[];
      summary?: string;
      keyDeadlines?: string[];
    };
    res.json({
      title: data.title ?? "Приказ",
      checklist: data.checklist ?? [],
      summary: data.summary ?? "",
      keyDeadlines: data.keyDeadlines ?? [],
    });
  } catch (err) {
    req.log.error({ err }, "AI translate order error");
    res.status(500).json({ error: "AI processing failed" });
  }
});

export default router;
