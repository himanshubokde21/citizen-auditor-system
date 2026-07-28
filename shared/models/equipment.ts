import { pgTable, uuid, text, decimal, timestamp, integer } from "drizzle-orm/pg-core";
import { reports } from "./reports";
import { createInsertSchema } from "drizzle-zod";
import z from "zod";


export const equipments = pgTable("equipments", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("equipment_name ").notNull(),
    hourlyRate: decimal("hourly_rate").notNull(),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().$onUpdateFn(() => new Date()),
})

export const requiredEquipments = pgTable("required_equipments", {
    id: uuid("id").primaryKey().defaultRandom(),
    reportId: uuid("report_id").references(() => reports.id).notNull(),
    equipmentId: uuid("equipment_id").references(() => equipments.id).notNull(),
    hoursUsed: integer("hours_used").notNull(),
    totalCost: decimal("total_cost").notNull(),
})

const insertEquipmentSchema = createInsertSchema(equipments).omit({
    id: true,
    updatedAt: true,
    createdAt: true,
})

const insertRequiredEquipmentSchema = createInsertSchema(requiredEquipments).omit({
    id: true
})

export type Equipment = typeof equipments.$inferSelect;
export type RequiredEquipment = typeof requiredEquipments.$inferSelect;

export type InsertEquipment = z.infer<typeof insertEquipmentSchema>;
export type InsertRequiredEquipment = z.infer<typeof insertRequiredEquipmentSchema>