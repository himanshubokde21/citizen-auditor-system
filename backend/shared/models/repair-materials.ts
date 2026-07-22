import { pgTable, serial, text, doublePrecision, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const repairMaterials = pgTable("repair_materials", {
  id: serial("id").primaryKey(),
  complaintType: text("complaint_type").notNull(),
  severity: text("severity").notNull(),
  name: text("name").notNull(),
  quantity: doublePrecision("quantity").notNull(),
  unit: text("unit").notNull(),
  category: text("category").notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

export const insertRepairMaterialSchema = createInsertSchema(repairMaterials).omit({ id: true });
export type RepairMaterial = typeof repairMaterials.$inferSelect;
export type InsertRepairMaterial = z.infer<typeof insertRepairMaterialSchema>;
