import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./auth";
import { reports } from "./reports";
import type { Report } from "./reports";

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

export type BidWithReport = Bid & { report: Report };
