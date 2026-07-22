import { pgTable, serial, text, integer, doublePrecision, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./auth";

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),

  area: text("area").notNull(),
  complaintType: text("complaint_type").notNull(),
  description: text("description").notNull(),
  estimatedImpact: text("estimated_impact").notNull(),
  isVerifiedByAdmin: boolean("is-verified-by-admmin").notNull().default(false),

  aiSummary: text("ai_summary"),
  severityScore: integer("severity_score").notNull().default(0),

  status: text("status").notNull().default("Report Sent"),

  contractorId: text("contractor_id").references(() => users.id),
  budget: integer("budget"),
  duration: text("duration"),
  requiredSkills: text("required_skills"),

  progressNote: text("progress_note"),

  estimatedCost: integer("estimated_cost"),
  materialCost: integer("material_cost"),
  laborCost: integer("labor_cost"),
  inflationPercentage: doublePrecision("inflation_percentage"),
  inflationStatus: text("inflation_status"),

  citizenRating: integer("citizen_rating"),
  citizenFeedback: text("citizen_feedback"),

  timestamp: timestamp("timestamp").defaultNow().notNull(),
  previousHash: text("previous_hash"),
  currentHash: text("current_hash"),

  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),

  descriptionOriginal: text("description_original"),
  descriptionTranslated: text("description_translated"),
  languageCode: text("language_code"),

  images: text("images"),
});

export const insertReportSchema = createInsertSchema(reports).omit({
  id: true,
  userId: true,
  timestamp: true,
  previousHash: true,
  currentHash: true,
  aiSummary: true,
  severityScore: true,
  status: true,
  contractorId: true,
  budget: true,
  duration: true,
  requiredSkills: true,
  progressNote: true,
  citizenRating: true,
  citizenFeedback: true,
  descriptionOriginal: true,
  descriptionTranslated: true,
  languageCode: true,
});

export type Report = typeof reports.$inferSelect;
export type InsertReport = z.infer<typeof insertReportSchema>;

export type UpdateReportStatusRequest = { status: string };
export type AssignContractorRequest = {
  contractorId: string;
  budget: number;
  duration: string;
  requiredSkills: string;
};
export type SubmitFeedbackRequest = { rating: number; feedback: string };
export type GenerateReportRequest = { chatContext: string };
export type GenerateReportResponse = {
  area: string;
  complaintType: string;
  description: string;
  estimatedImpact: string;
  fundMisuseEstimate?: string;
};
