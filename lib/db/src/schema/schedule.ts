import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const scheduleTable = pgTable("schedule", {
  id: serial("id").primaryKey(),
  className: text("class_name").notNull(),
  teacherId: integer("teacher_id").notNull(),
  substituteTeacherId: integer("substitute_teacher_id"),
  subject: text("subject").notNull(),
  dayOfWeek: integer("day_of_week").notNull(),
  period: integer("period").notNull(),
  room: text("room").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertScheduleSchema = createInsertSchema(scheduleTable).omit({ id: true, createdAt: true });
export type InsertSchedule = z.infer<typeof insertScheduleSchema>;
export type Schedule = typeof scheduleTable.$inferSelect;
