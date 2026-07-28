import { pgTable, text, integer, uuid, timestamp } from "drizzle-orm/pg-core"
import { citizens } from "./auth"
import { reports } from "./reports"
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod"

export const feedbacks = pgTable("feedbacks", {
    id: uuid("id").primaryKey().defaultRandom(),
    citizenId: uuid("citizen_id").references(() => citizens.id).notNull(),
    reportId: uuid("report_id").references(() => reports.id).notNull(),
    resolutionRating: integer("resolution_rating").notNull(),
    content: text("content").notNull(),
    adminRating: integer("admin_rating").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

const insertFeedbackSchema = createInsertSchema(feedbacks).omit({
    id: true,
    createdAt: true,
})

export type Feedback = typeof feedbacks.$inferSelect;
export type InsertFeedback = z.infer<typeof insertFeedbackSchema>

