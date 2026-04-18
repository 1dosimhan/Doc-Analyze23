import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, tasksTable, staffTable } from "@workspace/db";
import {
  CreateTaskBody,
  UpdateTaskBody,
  UpdateTaskParams,
  DeleteTaskParams,
  ListTasksQueryParams,
} from "@workspace/api-zod";

async function enrichTask(task: typeof tasksTable.$inferSelect) {
  if (task.assignedToId) {
    const [staff] = await db.select().from(staffTable).where(eq(staffTable.id, task.assignedToId));
    return { ...task, assignedToName: staff?.name ?? null };
  }
  return { ...task, assignedToName: null };
}

const router: IRouter = Router();

router.get("/tasks", async (req, res): Promise<void> => {
  const queryParams = ListTasksQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }
  const conditions = [];
  if (queryParams.data.status) {
    conditions.push(eq(tasksTable.status, queryParams.data.status));
  }
  if (queryParams.data.assignedToId != null) {
    conditions.push(eq(tasksTable.assignedToId, queryParams.data.assignedToId));
  }
  const tasks = conditions.length > 0
    ? await db.select().from(tasksTable).where(and(...conditions)).orderBy(tasksTable.createdAt)
    : await db.select().from(tasksTable).orderBy(tasksTable.createdAt);
  const allStaff = await db.select().from(staffTable);
  const staffMap = new Map(allStaff.map(s => [s.id, s.name]));
  const enriched = tasks.map(t => ({ ...t, assignedToName: t.assignedToId ? (staffMap.get(t.assignedToId) ?? null) : null }));
  res.json(enriched);
});

router.post("/tasks", async (req, res): Promise<void> => {
  const parsed = CreateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [task] = await db.insert(tasksTable).values({
    ...parsed.data,
    status: parsed.data.status ?? "pending",
    createdBy: parsed.data.createdBy ?? "Директор",
  }).returning();
  const enriched = await enrichTask(task);
  res.status(201).json(enriched);
});

router.patch("/tasks/:id", async (req, res): Promise<void> => {
  const params = UpdateTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [task] = await db.update(tasksTable).set(parsed.data).where(eq(tasksTable.id, params.data.id)).returning();
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  const enriched = await enrichTask(task);
  res.json(enriched);
});

router.delete("/tasks/:id", async (req, res): Promise<void> => {
  const params = DeleteTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [task] = await db.delete(tasksTable).where(eq(tasksTable.id, params.data.id)).returning();
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
