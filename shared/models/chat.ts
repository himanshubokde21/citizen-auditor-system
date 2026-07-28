import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { reports } from "./reports"
import { citizens, admins, contractors } from "./auth";

export const reportConversations = pgTable("report_conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  reportId: uuid("report_id").references(() => reports.id),
  messageId: uuid("message_id").references(() => messages.id),
  citizenId: uuid("citizen_id").references(() => citizens.id),
  adminId: uuid("admin_id").references(() => admins.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const projectConversations = pgTable("project_conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  reportId: uuid("report_id").references(() => reports.id),
  messageId: uuid("message_id").references(() => messages.id),
  contractorId: uuid("contractor_id").references(() => contractors.id),
  adminId: uuid("admin_id").references(() => admins.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertProjectConversationSchema = createInsertSchema(projectConversations).omit({
  id: true,
  createdAt: true,
});

export const insertReportConversationSchema = createInsertSchema(reportConversations).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export type Message = typeof messages.$inferSelect;
export type ProjectConversation = typeof projectConversations.$inferSelect;
export type ReportConversation = typeof reportConversations.$inferSelect;

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type InsertProjectConversation = z.infer<typeof insertProjectConversationSchema>;
export type insertReportConversation = z.infer<typeof insertReportConversationSchema>;

