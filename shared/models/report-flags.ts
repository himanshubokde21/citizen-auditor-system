import { pgTable, uuid, text, timestamp, decimal } from "drizzle-orm/pg-core";
import { users } from "./auth";
import { reports } from "./reports";
import { FlagCategoriesEnum, FlagStatusEnum, ReportStatusEnum } from "@shared/constants/routes";
import { createInsertSchema } from "drizzle-zod";
import z from "zod";

export const reportFlags = pgTable("report_flags", {
  id: uuid("id").primaryKey().defaultRandom(),
  reportId: uuid("report_id").notNull().references(() => reports.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id),
  category: FlagCategoriesEnum("flag_category").notNull(),
  reason: text("reason").notNull(),
  status: FlagStatusEnum("flag_status").notNull(),
  inflationPct: decimal("inflation_pct"),
  preFlagStatus: ReportStatusEnum("pre_flag_status").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("created_at").defaultNow().$onUpdateFn(() => new Date()).notNull(),
});

export type ReportFlag = typeof reportFlags.$inferSelect;

export type FlagWithReport = ReportFlag & {
  report: Report;
};

const insertReportFlagSchema = createInsertSchema(reportFlags).omit({
  id: true,
  createdAt: true,
})

export type InsertReportFlag = z.infer<typeof insertReportFlagSchema>
