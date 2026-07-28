import { pgTable, integer, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./auth";
import { reports } from "./reports";
import type { Report } from "./reports";
import { messages } from "./chat";

export const bids = pgTable("bids", {
  id: uuid("id").primaryKey().defaultRandom(),
  reportId: uuid("report_id").notNull().references(() => reports.id, { onDelete: "cascade" }),
  contractorId: uuid("contractor_id").notNull().references(() => users.id),
  bidAmount: integer("bid_amount").notNull(),
  completionTime: text("completion_time").notNull(),
  statement: text("contractor_statement").references(() => messages.id).notNull(),
  status: text("status").notNull().default("pending"),
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
});

export const insertBidSchema = createInsertSchema(bids).omit({
  id: true,
  submittedAt: true,
});

export type Bid = typeof bids.$inferSelect;
export type InsertBid = z.infer<typeof insertBidSchema>;

export type BidWithContractor = Bid & {
  contractorName: string;
  contractorEmail: string | null;
};

export type BidWithReport = Bid & { report: Report };
