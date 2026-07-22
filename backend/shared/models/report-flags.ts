import { pgTable, serial, integer, text, timestamp, doublePrecision } from "drizzle-orm/pg-core";
import { users } from "./auth";
import { reports } from "./reports";
import type { Report } from "./reports";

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
  budget_inflation:     "Budget Inflation",
  contractor_collusion: "Contractor Collusion",
  bribe_suspected:      "Bribe Suspected",
  work_not_done:        "Work Not Done",
  poor_quality:         "Poor Quality",
  other:                "Other",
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
