import { pgTable, text, decimal, date, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { admins, contractors, users } from "./auth";
import { DepartmentEnum } from "@shared/constants/routes";

export const transparencyProjects = pgTable("transparency_projects", {
  id: uuid("id").primaryKey(),
  projectName: text("project_name").notNull(),
  department: DepartmentEnum("department").notNull(),
  contractorId: uuid("contractor_id").references(() => contractors.id),
  adminId: uuid("admin_id").references(() => admins.id),
  estimatedBudget: decimal("estimated_budget").notNull(),
  finalCost: decimal("final_cost"),
  startDate: date("start_date").notNull(),
  expectedCompletionDate: date("expected_completion_date").notNull(),
  actualCompletionDate: date("actual_completion_date"),
});

export const insertTransparencyProjectSchema = createInsertSchema(transparencyProjects).omit({ id: true });
export type TransparencyProject = typeof transparencyProjects.$inferSelect;
export type InsertTransparencyProject = z.infer<typeof insertTransparencyProjectSchema>;

export type TransparencyProjectRow = TransparencyProject & {
  contractorName: string;
  adminName: string;
  inflationPct: number | null;
  delayDays: number | null;
  reportStatus: string | null;
  aiEstimatedCost: number | null;
  materialCost: number | null;
  laborCost: number | null;
  storedInflationPct: number | null;
  inflationStatus: string | null;
  adminBudget: number | null;
};

export type ContractorStats = {
  contractorId: string;
  contractorName: string;
  totalProjects: number;
  avgDelayDays: number;
  avgInflationPct: number;
};

export type AdminStats = {
  adminId: string;
  adminName: string;
  supervisedProjects: number;
  avgDelayDays: number;
  avgInflationPct: number;
};
