import { pgTable, serial, integer, text, timestamp, doublePrecision } from "drizzle-orm/pg-core";
import { users } from "./auth";
import { reports } from "./reports";
import { FlagCategories, FlagStatus } from "@constants/routes";
import { createInsertSchema } from "drizzle-zod";
import { flagReport } from "backend/src/services/storage/flags.storage";


export const reportFlags = pgTable("report_flags", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").notNull().references(() => reports.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id),
  category: FlagCategories("category").notNull(),
  reason: text("reason").notNull(),
  status: FlagStatus("status").notNull().default("pending"),
  inflationPct: doublePrecision("inflation_pct"),
  preFlagStatus: text("pre_flag_status"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ReportFlag = typeof reportFlags.$inferSelect;

export type FlagWithReport = ReportFlag & {
  report: Report;
};

const insertReportFlag = createInsertSchema(reportFlags).omit({
  id: true,
  createdAt: true,
})
