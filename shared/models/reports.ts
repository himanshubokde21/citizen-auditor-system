import { pgTable, uuid, decimal, text, integer, timestamp, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { citizens, contractors, admins } from "./auth";
import { ComplaintTypeEnum, ReportStatusEnum } from "@shared/constants/routes";

export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  citizenId: uuid("citizen_id").notNull().references(() => citizens.id),
  adminId: uuid("admin_id").references(() => admins.id).notNull(),

  area: text("area").notNull(),
  complaintType: ComplaintTypeEnum("complaint_type"),
  description: text("description").notNull(),
  estimatedImpact: text("estimated_impact").notNull(),
  isVerifiedByAdmin: boolean("is_verified_by_admmin").notNull().default(false),

  severityScore: integer("severity_score").notNull().default(0),
  status: ReportStatusEnum("report_status"),

  contractorId: uuid("contractor_id").references(() => contractors.id),
  budget: integer("budget"),
  duration: text("duration"),
  requiredSkills: text("required_skills"),

  previousHash: text("previous_hash"),
  currentHash: text("current_hash"),

  latitude: decimal("latitude"),
  longitude: decimal("longitude"),

  descriptionTranslated: text("description_translated"),
  languageCode: text("language_code"),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdateFn(() => new Date()),
});

export const insertReportSchema = createInsertSchema(reports).omit({
  id: true,
  previousHash: true,
  currentHash: true,
  contractorId: true,
  budget: true,
  duration: true,
  requiredSkills: true,
  descriptionTranslated: true,
  languageCode: true,
});

type ReportRow = typeof reports.$inferSelect;
export type Report = Omit<ReportRow, "status" | "complaintType"> & {
  status: NonNullable<ReportRow["status"]>;
  complaintType: NonNullable<ReportRow["complaintType"]>;
  timestamp?: Date | string | null;
  descriptionOriginal?: string | null;
  progressNote?: string | null;
  aiSummary?: string | null;
  citizenRating?: number | null;
  images?: string | null;
};
export type InsertReport = z.infer<typeof insertReportSchema>;

export type UpdateReportStatusRequest = { status: string };
export type AssignContractorRequest = {
  contractorId: string;
  budget: number;
  duration: string;
  requiredSkills?: string | string[];
};
export type SubmitFeedbackRequest = { resolutionRating?: number; content?: string; adminRating?: number; rating?: number; feedback?: string };
export type GenerateReportRequest = { chatContext: string };
export type GenerateReportResponse = {
  area: string;
  complaintType: string;
  description: string;
  estimatedImpact: string;
  fundMisuseEstimate?: string;
};
