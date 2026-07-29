import { pgTable, uuid, decimal, integer, timestamp, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { reports } from "./reports";

export const estimatedCost = pgTable("system_estimated_cost", {
    id: uuid("id").primaryKey().defaultRandom(),
    reportId: uuid("report_id").references(() => reports.id).notNull(),
    materialCost: decimal("material_cost").notNull(),
    labourCost: decimal("labour_cost").notNull(),
    equipmentCost: decimal("equipment_cost").notNull(),
    transportCost: decimal("transport_cost").notNull(),
    miscellaneousCost: decimal("miscellaneous_cost").notNull(),
    estimatedCost: decimal("estimated_cost").notNull(),
    confidence: integer("confidence_score").notNull(),
    modelVersion: text("model_version").notNull(),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().$onUpdateFn(() => new Date()),
})

const insertEstimatedCostSchema = createInsertSchema(estimatedCost).omit({
    id: true,
})

export type EstimatedCost = typeof estimatedCost.$inferSelect;
export type InsertEstimatedCost = z.infer<typeof insertEstimatedCostSchema>;