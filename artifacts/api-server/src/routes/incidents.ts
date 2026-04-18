import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, incidentsTable, staffTable } from "@workspace/db";
import {
  CreateIncidentBody,
  UpdateIncidentBody,
  UpdateIncidentParams,
  ListIncidentsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/incidents", async (req, res): Promise<void> => {
  const queryParams = ListIncidentsQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }
  const incidents = queryParams.data.status
    ? await db.select().from(incidentsTable).where(eq(incidentsTable.status, queryParams.data.status)).orderBy(incidentsTable.createdAt)
    : await db.select().from(incidentsTable).orderBy(incidentsTable.createdAt);
  const allStaff = await db.select().from(staffTable);
  const staffMap = new Map(allStaff.map(s => [s.id, s.name]));
  const enriched = incidents.map(i => ({ ...i, assignedToName: i.assignedToId ? (staffMap.get(i.assignedToId) ?? null) : null }));
  res.json(enriched);
});

router.post("/incidents", async (req, res): Promise<void> => {
  const parsed = CreateIncidentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [incident] = await db.insert(incidentsTable).values({
    ...parsed.data,
    status: parsed.data.status ?? "open",
  }).returning();
  const allStaff = await db.select().from(staffTable);
  const staffMap = new Map(allStaff.map(s => [s.id, s.name]));
  res.status(201).json({ ...incident, assignedToName: incident.assignedToId ? (staffMap.get(incident.assignedToId) ?? null) : null });
});

router.patch("/incidents/:id", async (req, res): Promise<void> => {
  const params = UpdateIncidentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateIncidentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [incident] = await db.update(incidentsTable).set(parsed.data).where(eq(incidentsTable.id, params.data.id)).returning();
  if (!incident) {
    res.status(404).json({ error: "Incident not found" });
    return;
  }
  const allStaff = await db.select().from(staffTable);
  const staffMap = new Map(allStaff.map(s => [s.id, s.name]));
  res.json({ ...incident, assignedToName: incident.assignedToId ? (staffMap.get(incident.assignedToId) ?? null) : null });
});

export default router;
