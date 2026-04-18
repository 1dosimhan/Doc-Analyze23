import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, scheduleTable, staffTable } from "@workspace/db";
import {
  CreateScheduleSlotBody,
  UpdateScheduleSlotBody,
  UpdateScheduleSlotParams,
  ListScheduleQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/schedule", async (req, res): Promise<void> => {
  const queryParams = ListScheduleQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }
  const conditions = [];
  if (queryParams.data.dayOfWeek != null) {
    conditions.push(eq(scheduleTable.dayOfWeek, queryParams.data.dayOfWeek));
  }
  if (queryParams.data.teacherId != null) {
    conditions.push(eq(scheduleTable.teacherId, queryParams.data.teacherId));
  }
  const slots = conditions.length > 0
    ? await db.select().from(scheduleTable).where(and(...conditions)).orderBy(scheduleTable.period)
    : await db.select().from(scheduleTable).orderBy(scheduleTable.dayOfWeek, scheduleTable.period);
  res.json(slots);
});

router.post("/schedule", async (req, res): Promise<void> => {
  const parsed = CreateScheduleSlotBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [slot] = await db.insert(scheduleTable).values(parsed.data).returning();
  res.status(201).json(slot);
});

router.get("/schedule/today", async (req, res): Promise<void> => {
  const today = new Date();
  const dayOfWeek = today.getDay() === 0 ? 7 : today.getDay();
  const slots = await db.select().from(scheduleTable).where(eq(scheduleTable.dayOfWeek, dayOfWeek)).orderBy(scheduleTable.period);
  const allStaff = await db.select().from(staffTable);
  const staffMap = new Map(allStaff.map(s => [s.id, s]));
  const result = slots.map(slot => ({
    ...slot,
    teacherName: staffMap.get(slot.teacherId)?.name ?? "Неизвестно",
    substituteTeacherName: slot.substituteTeacherId ? (staffMap.get(slot.substituteTeacherId)?.name ?? null) : null,
  }));
  res.json(result);
});

router.patch("/schedule/:id", async (req, res): Promise<void> => {
  const params = UpdateScheduleSlotParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateScheduleSlotBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [slot] = await db.update(scheduleTable).set(parsed.data).where(eq(scheduleTable.id, params.data.id)).returning();
  if (!slot) {
    res.status(404).json({ error: "Schedule slot not found" });
    return;
  }
  res.json(slot);
});

export default router;
