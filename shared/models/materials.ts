import { pgTable, uuid, text, decimal, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { reports } from "./reports";

export const materials = pgTable("materials", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  price: decimal("price").notNull(),
  unit: text("unit").notNull(),
  category: text("category").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdateFn(() => new Date())
});

export const repairMaterials = pgTable("repair_materials", {
  id: uuid("id").primaryKey().defaultRandom(),
  reportId: uuid("report_id").references(() => reports.id).notNull(),
  materialId: uuid("materials_id").references(() => materials.id).notNull(),
  unitPrice: decimal("unit_price").notNull(),
  quantity: integer("quantity").notNull(),
  totalCost: decimal("cost").notNull()
})

const insertMaterialSchema = createInsertSchema(materials).omit({ id: true });
const insertRepairMaterialSchema = createInsertSchema(repairMaterials).omit({ id: true })

export type Material = typeof materials.$inferSelect;
export type RepairMaterials = typeof repairMaterials.$inferSelect

export type InsertMaterial = z.infer<typeof insertMaterialSchema>;
export type InsertRepairMaterial = z.infer<typeof insertRepairMaterialSchema>;
