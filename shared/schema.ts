import {
  pgTable,
  serial,
  text,
  integer,
  doublePrecision,
  timestamp,
  date,
  boolean
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./models/auth";
import { sql } from "drizzle-orm";

export * from "./models/auth";
export * from "./models/chat";

export const userRoles = ['citizen', 'contractor', 'admin'] as const;
export const zUserRole = z.enum(userRoles);

export const userProfiles = pgTable("user_profiles", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id).unique(),
  role: text("role").notNull().default("citizen"),
});

export const insertUserProfileSchema = createInsertSchema(userProfiles).omit({ id: true });
export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertUserProfile = z.infer<typeof insertUserProfileSchema>;

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),

  area: text("area").notNull(),
  complaintType: text("complaint_type").notNull(),
  description: text("description").notNull(),
  estimatedImpact: text("estimated_impact").notNull(),
  fundMisuseEstimate: text("fund_misuse_estimate"),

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

// ─── Repair Materials Catalogue ───────────────────────────────────────────────
// Pre-seeded per complaint type so Step 2 is a fast DB lookup (no AI call)

export const repairMaterials = pgTable("repair_materials", {
  id: serial("id").primaryKey(),
  complaintType: text("complaint_type").notNull(),   // e.g. "pothole", "broken road"
  severity: text("severity").notNull(),              // "low" | "medium" | "high" | "critical"
  name: text("name").notNull(),                      // e.g. "Bituminous Macadam"
  quantity: doublePrecision("quantity").notNull(),
  unit: text("unit").notNull(),                      // "kg" | "sqm" | "hours" | "units" | "litre" | "trips"
  category: text("category").notNull(),              // "material" | "labor" | "equipment" | "transport"
  isActive: boolean("is_active").notNull().default(true),
});

export const insertRepairMaterialSchema = createInsertSchema(repairMaterials).omit({ id: true });
export type RepairMaterial = typeof repairMaterials.$inferSelect;
export type InsertRepairMaterial = z.infer<typeof insertRepairMaterialSchema>;

// ─── Bids ─────────────────────────────────────────────────────────────────────

export const bids = pgTable("bids", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").notNull().references(() => reports.id, { onDelete: "cascade" }),
  contractorId: text("contractor_id").notNull().references(() => users.id),
  bidAmount: integer("bid_amount").notNull(),
  completionTime: text("completion_time").notNull(),
  notes: text("notes"),
  status: text("status").notNull().default("pending"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const insertBidSchema = createInsertSchema(bids).omit({
  id: true,
  contractorId: true,
  status: true,
  timestamp: true,
});

export type Bid = typeof bids.$inferSelect;
export type InsertBid = z.infer<typeof insertBidSchema>;

export type BidWithContractor = Bid & {
  contractorName: string;
  contractorEmail: string | null;
};

// ─── Transparency Projects ────────────────────────────────────────────────────

export const transparencyProjects = pgTable("transparency_projects", {
  id: serial("id").primaryKey(),
  projectName: text("project_name").notNull(),
  department: text("department").notNull(),
  contractorId: text("contractor_id").references(() => users.id),
  adminId: text("admin_id").references(() => users.id),
  estimatedBudget: integer("estimated_budget").notNull(),
  finalCost: integer("final_cost"),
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

// ─── Report Flags ─────────────────────────────────────────────────────────────

export const FLAG_CATEGORIES = [
  "budget_inflation",
  "contractor_collusion",
  "bribe_suspected",
  "work_not_done",
  "poor_quality",
  "other",
] as const;
export type FlagCategory = typeof FLAG_CATEGORIES[number];

export const FLAG_CATEGORY_LABELS: Record<FlagCategory, string> = {
  budget_inflation:      "Budget Inflation",
  contractor_collusion:  "Contractor Collusion",
  bribe_suspected:       "Bribe Suspected",
  work_not_done:         "Work Not Done",
  poor_quality:          "Poor Quality",
  other:                 "Other",
};

export const FLAG_STATUSES = ["pending", "approved", "dismissed"] as const;
export type FlagStatus = typeof FLAG_STATUSES[number];

export const reportFlags = pgTable("report_flags", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").notNull().references(() => reports.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id),
  category: text("category").notNull(),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("pending"),
  inflationPct: doublePrecision("inflation_pct"),
  preFlagStatus: text("pre_flag_status"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export type ReportFlag = typeof reportFlags.$inferSelect;

export type FlagWithReport = ReportFlag & {
  report: Report;
};

// ─── Cost Estimations ─────────────────────────────────────────────────────────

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
