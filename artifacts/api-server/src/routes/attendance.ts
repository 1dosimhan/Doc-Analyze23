import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, attendanceTable } from "@workspace/db";
import { CreateAttendanceBody, ListAttendanceQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/attendance", async (req, res): Promise<void> => {
  const queryParams = ListAttendanceQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }
  const records = queryParams.data.date
    ? await db.select().from(attendanceTable).where(eq(attendanceTable.date, queryParams.data.date)).orderBy(attendanceTable.className)
    : await db.select().from(attendanceTable).orderBy(attendanceTable.date, attendanceTable.className);
  res.json(records);
});

router.post("/attendance", async (req, res): Promise<void> => {
  const parsed = CreateAttendanceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [record] = await db.insert(attendanceTable).values(parsed.data).returning();
  res.status(201).json(record);
});

router.get("/attendance/today-summary", async (req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];
  const records = await db.select().from(attendanceTable).where(eq(attendanceTable.date, today));
  const totalPresent = records.reduce((sum, r) => sum + r.present, 0);
  const totalAbsent = records.reduce((sum, r) => sum + r.absent, 0);
  const totalStudents = records.reduce((sum, r) => sum + r.total, 0);
  const classBreakdown = records.map(r => ({
    className: r.className,
    present: r.present,
    absent: r.absent,
    total: r.total,
  }));
  res.json({
    date: today,
    totalPresent,
    totalAbsent,
    totalStudents,
    classBreakdown,
    lastUpdated: new Date().toISOString(),
  });
});

export default router;
