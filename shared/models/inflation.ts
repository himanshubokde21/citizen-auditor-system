import { pgTable, text, decimal, uuid, timestamp } from "drizzle-orm/pg-core"
import { createInsertSchema } from "drizzle-zod"
import z from "zod";
import { reports } from "./reports";

export const inflations = pgTable("inflations", {
    id: uuid("id").primaryKey().defaultRandom(),
    reportId: uuid("report_id").references(() => reports.id).notNull(),
    inflationPercentage: decimal("inflation_percentage").notNull(),
    inflationStatus: text("inflation_status").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

const insertInflationSchema = createInsertSchema(inflations).omit({
    id: true,
    createdAt: true,
});

export type Inflation = typeof inflations.$inferSelect;
export type InsertInflation = z.infer<typeof insertInflationSchema>



