import { db } from "../../db/database";
import { bids } from "@shared/models/bids";
import { reports } from "@shared/models/reports";
import { users } from "@shared/models/auth";
import { eq, desc, and } from "drizzle-orm";
import type { Bid, BidWithContractor } from "@shared/models/bids";
import type { Report } from "@shared/models/reports";
import type { SubmitBidData } from "../../types/storage.types";
import { INFLATION_THRESHOLD_PCT, INFLATION_STATUS_FLAGGED, INFLATION_STATUS_NORMAL } from "../../constants/inflation";

export async function submitBid(data: SubmitBidData): Promise<Bid> {
  const [bid] = await db.insert(bids).values({
    reportId: data.reportId,
    contractorId: data.contractorId,
    bidAmount: data.bidAmount,
    completionTime: data.completionTime,
    notes: data.notes || null,
    status: "pending",
  }).returning();
  return bid;
}

export async function getBidsForReport(reportId: number): Promise<BidWithContractor[]> {
  const rows = await db.select({
    id: bids.id,
    reportId: bids.reportId,
    contractorId: bids.contractorId,
    bidAmount: bids.bidAmount,
    completionTime: bids.completionTime,
    notes: bids.notes,
    status: bids.status,
    timestamp: bids.timestamp,
    contractorFirstName: users.firstName,
    contractorLastName: users.lastName,
    contractorEmail: users.email,
  })
    .from(bids)
    .leftJoin(users, eq(bids.contractorId, users.id))
    .where(eq(bids.reportId, reportId))
    .orderBy(bids.bidAmount);

  return rows.map(r => ({
    id: r.id,
    reportId: r.reportId,
    contractorId: r.contractorId,
    bidAmount: r.bidAmount,
    completionTime: r.completionTime,
    notes: r.notes,
    status: r.status,
    timestamp: r.timestamp,
    contractorName: [r.contractorFirstName, r.contractorLastName].filter(Boolean).join(" ") || r.contractorEmail || "Unknown",
    contractorEmail: r.contractorEmail,
  }));
}

export async function getMyBids(contractorId: string): Promise<(Bid & { report: Report })[]> {
  const myBids = await db.select().from(bids).where(eq(bids.contractorId, contractorId)).orderBy(desc(bids.timestamp));
  const result: (Bid & { report: Report })[] = [];
  for (const bid of myBids) {
    const [report] = await db.select().from(reports).where(eq(reports.id, bid.reportId));
    if (report) result.push({ ...bid, report });
  }
  return result;
}

export async function getExistingBid(reportId: number, contractorId: string): Promise<Bid | undefined> {
  const [bid] = await db.select().from(bids)
    .where(and(eq(bids.reportId, reportId), eq(bids.contractorId, contractorId)));
  return bid;
}

export async function acceptBid(bidId: number): Promise<Report> {
  const [bid] = await db.select().from(bids).where(eq(bids.id, bidId));
  if (!bid) throw new Error("Bid not found");

  await db.update(bids).set({ status: "accepted" }).where(eq(bids.id, bidId));
  await db.update(bids)
    .set({ status: "rejected" })
    .where(and(eq(bids.reportId, bid.reportId), eq(bids.status, "pending")));

  const [currentReport] = await db.select().from(reports).where(eq(reports.id, bid.reportId));
  const estimatedCost = currentReport?.estimatedCost ?? null;
  let inflationPercentage: number | null = null;
  let inflationStatus: string | null = null;
  if (estimatedCost != null && estimatedCost > 0) {
    inflationPercentage = ((bid.bidAmount - estimatedCost) / estimatedCost) * 100;
    inflationStatus = inflationPercentage > INFLATION_THRESHOLD_PCT ? INFLATION_STATUS_FLAGGED : INFLATION_STATUS_NORMAL;
  }

  const updateData: any = {
    contractorId: bid.contractorId,
    budget: bid.bidAmount,
    duration: bid.completionTime,
    status: "Contractor Selected",
  };
  if (inflationPercentage !== null) updateData.inflationPercentage = inflationPercentage;
  if (inflationStatus !== null) updateData.inflationStatus = inflationStatus;

  const [updated] = await db.update(reports).set(updateData).where(eq(reports.id, bid.reportId)).returning();
  return updated;
}
