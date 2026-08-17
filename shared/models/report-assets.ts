import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { reports } from "./reports";

export const reportAssets = pgTable("report_assets", {
    id: uuid("id").primaryKey().defaultRandom(),
    reportId: uuid("report_id").notNull().references(() => reports.id),
    reportImageUrl: text("report_image_url").notNull(),
    reportImageId: text("report_image_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().$onUpdateFn(() => new Date()).notNull(),
});

export type ReportAssets = typeof reportAssets.$inferSelect;

export type InsertReportAssets = typeof reportAssets.$inferInsert;
