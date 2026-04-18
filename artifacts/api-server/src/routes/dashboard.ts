import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, staffTable, tasksTable, incidentsTable, attendanceTable, chatMessagesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];
  const [allStaff, pendingTasksList, openIncidentsList, todayAttendance, recentTasksList, recentIncidentsList, unprocessedMessages] = await Promise.all([
    db.select().from(staffTable),
    db.select().from(tasksTable).where(eq(tasksTable.status, "pending")),
    db.select().from(incidentsTable).where(eq(incidentsTable.status, "open")),
    db.select().from(attendanceTable).where(eq(attendanceTable.date, today)),
    db.select().from(tasksTable).orderBy(tasksTable.createdAt).limit(5),
    db.select().from(incidentsTable).orderBy(incidentsTable.createdAt).limit(5),
    db.select().from(chatMessagesTable).where(eq(chatMessagesTable.isParsed, false)),
  ]);

  const staffMap = new Map(allStaff.map(s => [s.id, s.name]));

  const totalPresent = todayAttendance.reduce((s, r) => s + r.present, 0);
  const totalAbsent = todayAttendance.reduce((s, r) => s + r.absent, 0);
  const totalStudents = todayAttendance.reduce((s, r) => s + r.total, 0);

  const enrichedTasks = recentTasksList.map(t => ({ ...t, assignedToName: t.assignedToId ? (staffMap.get(t.assignedToId) ?? null) : null }));
  const enrichedIncidents = recentIncidentsList.map(i => ({ ...i, assignedToName: i.assignedToId ? (staffMap.get(i.assignedToId) ?? null) : null }));

  res.json({
    totalStaff: allStaff.length,
    staffAvailable: allStaff.filter(s => s.isAvailable).length,
    pendingTasks: pendingTasksList.length,
    openIncidents: openIncidentsList.length,
    todayAttendance: {
      date: today,
      totalPresent,
      totalAbsent,
      totalStudents,
      classBreakdown: todayAttendance.map(r => ({ className: r.className, present: r.present, absent: r.absent, total: r.total })),
      lastUpdated: new Date().toISOString(),
    },
    recentTasks: enrichedTasks,
    recentIncidents: enrichedIncidents,
    unprocessedMessages: unprocessedMessages.length,
  });
});

export default router;
