import { db } from "../../db/database";
import { bids } from "@shared/models/bids";
import { reports } from "@shared/models/reports";
import { users } from "@shared/models/auth";
import { eq, desc, and } from "drizzle-orm";
import type { Bid, BidWithContractor } from "@shared/models/bids";
import type { Report } from "@shared/models/reports";
import type { SubmitBidData } from "../../types/storage.types";
import { toDisplayReport } from "../report-status.service";

export async function submitBid(data: SubmitBidData): Promise<Bid> {
  const [bid] = await db.insert(bids).values({
    reportId: String(data.reportId),
    contractorId: data.contractorId,
    bidAmount: data.bidAmount,
    completionTime: data.completionTime,
    statement: data.statement,
    status: "pending",
  }).returning();
  return bid;
}

export async function getBidsForReport(reportId: string | number): Promise<BidWithContractor[]> {
  const rows = await db.select({
    id: bids.id,
    reportId: bids.reportId,
    contractorId: bids.contractorId,
    bidAmount: bids.bidAmount,
    completionTime: bids.completionTime,
    statement: bids.statement,
    status: bids.status,
    submittedAt: bids.submittedAt,
    contractorEmail: users.email,
  })
    .from(bids)
    .leftJoin(users, eq(bids.contractorId, users.id))
    .where(eq(bids.reportId, String(reportId)))
    .orderBy(bids.bidAmount);

  return rows.map(r => ({
    id: r.id,
    reportId: r.reportId,
    contractorId: r.contractorId,
    bidAmount: r.bidAmount,
    completionTime: r.completionTime,
    statement: r.statement,
    status: r.status,
    submittedAt: r.submittedAt,
    contractorName: r.contractorEmail || "Unknown",
    contractorEmail: r.contractorEmail,
  }));
}

export async function getMyBids(contractorId: string): Promise<(Bid & { report: Report })[]> {
  const myBids = await db.select().from(bids).where(eq(bids.contractorId, contractorId)).orderBy(desc(bids.submittedAt));
  const result: (Bid & { report: Report })[] = [];
  for (const bid of myBids) {
    const [report] = await db.select().from(reports).where(eq(reports.id, bid.reportId));
    if (report) result.push({ ...bid, report: toDisplayReport(report as any) });
  }
  return result;
}

export async function getExistingBid(reportId: string | number, contractorId: string): Promise<Bid | undefined> {
  const [bid] = await db.select().from(bids)
    .where(and(eq(bids.reportId, String(reportId)), eq(bids.contractorId, contractorId)));
  return bid;
}

export async function acceptBid(bidId: string | number): Promise<Report> {
  const [bid] = await db.select().from(bids).where(eq(bids.id, String(bidId)));
  if (!bid) throw new Error("Bid not found");

  await db.update(bids).set({ status: "accepted" }).where(eq(bids.id, String(bidId)));
  await db.update(bids).set({ status: "rejected" }).where(and(eq(bids.reportId, bid.reportId), eq(bids.status, "pending")));

  const [updated] = await db.update(reports).set({
    contractorId: bid.contractorId,
    budget: bid.bidAmount,
    duration: bid.completionTime,
    status: "Contractor Selected",
  }).where(eq(reports.id, bid.reportId)).returning();
  return toDisplayReport(updated as any);
}
