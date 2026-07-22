import { pgTable, serial, integer, text, doublePrecision, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { reports } from "./reports";

export const costEstimations = pgTable("cost_estimations", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").notNull().references(() => reports.id, { onDelete: "cascade" }),
  visionAnalysis: text("vision_analysis"),
  imageCount: integer("image_count").default(0),
  visionConfidence: doublePrecision("vision_confidence"),
  components: text("components"),
  componentConfidence: doublePrecision("component_confidence"),
  materialCost: integer("material_cost"),
  laborCost: integer("labor_cost"),
  equipmentCost: integer("equipment_cost"),
  transportCost: integer("transport_cost"),
  totalEstimatedCost: integer("total_estimated_cost"),
  claimedCost: integer("claimed_cost"),
  fraudProbability: doublePrecision("fraud_probability"),
  riskLevel: text("risk_level"),
  auditRecommendations: text("audit_recommendations"),
  source: text("source").notNull().default("text"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCostEstimationSchema = createInsertSchema(costEstimations).omit({
  id: true, createdAt: true,
});
export type CostEstimation = typeof costEstimations.$inferSelect;
export type InsertCostEstimation = z.infer<typeof insertCostEstimationSchema>;
