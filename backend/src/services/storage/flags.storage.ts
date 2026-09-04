import { db } from "../../db/database";
import { reportFlags } from "@shared/models/report-flags";
import { reports } from "@shared/models/reports";
import { bids } from "@shared/models/bids";
import { eq, desc, and } from "drizzle-orm";
import { cache, TTL } from "../../cache/redis";
import type { ReportFlag } from "@shared/models/report-flags";
import type { Report } from "@shared/models/reports";
import type { CorruptionStats } from "../../types/storage.types";
import { toDisplayReport } from "../report-status.service";

const KEY = {
  counts: () => "flags:counts",
  all: () => "flags:all",
  corruption: () => "flags:corruption",
  userFlag: (reportId: string | number, userId: string) => `flags:user:${reportId}:${userId}`,
};

function invalidateFlags() {
  return cache.flush("flags:*");
}

export async function flagReport(reportId: string | number, userId: string, category: string, reason: string): Promise<{ flag: ReportFlag; inflationPct: number | null; blocked: boolean; blockReason?: string }> {
  const [report] = await db.select().from(reports).where(eq(reports.id, String(reportId)));
  if (!report) throw new Error("Report not found");

  const [flag] = await db.insert(reportFlags)
    .values({ reportId: String(reportId), userId, category: category as ReportFlag["category"], reason, inflationPct: null, preFlagStatus: report.status ?? "report Received", status: "pending" })
    .returning();

  await db.update(reports).set({ status: "report varified" }).where(eq(reports.id, String(reportId)));
  await invalidateFlags();
  await cache.flush("reports:*");
  return { flag, inflationPct: null, blocked: false };
}

export async function hasUserFlaggedReport(reportId: string | number, userId: string): Promise<boolean> {
  const key = KEY.userFlag(String(reportId), userId);
  const cached = await cache.get<boolean>(key);
  if (cached !== null) return cached;
  const [flag] = await db.select().from(reportFlags).where(and(eq(reportFlags.reportId, String(reportId)), eq(reportFlags.userId, userId)));
  const result = !!flag;
  await cache.set(key, result, TTL.MEDIUM);
  return result;
}

export async function getFlagCountsAll(): Promise<Record<string, number>> {
  const cached = await cache.get<Record<string, number>>(KEY.counts());
  if (cached) return cached;
  const flags = await db.select({ reportId: reportFlags.reportId }).from(reportFlags).where(eq(reportFlags.status, "pending"));
  const counts: Record<string, number> = {};
  for (const f of flags) counts[f.reportId] = (counts[f.reportId] || 0) + 1;
  await cache.set(KEY.counts(), counts, TTL.MEDIUM);
  return counts;
}

export async function getAllFlagsWithReports(): Promise<{ flag: ReportFlag; report: Report }[]> {
  const cached = await cache.get<{ flag: ReportFlag; report: Report }[]>(KEY.all());
  if (cached) return cached;
  const allFlags = await db.select().from(reportFlags).orderBy(desc(reportFlags.createdAt));
  const result: { flag: ReportFlag; report: Report }[] = [];
  for (const flag of allFlags) {
    const [report] = await db.select().from(reports).where(eq(reports.id, flag.reportId));
    if (report) result.push({ flag, report: toDisplayReport(report as any) });
  }
  await cache.set(KEY.all(), result, TTL.MEDIUM);
  return result;
}

export async function approveFlag(flagId: string | number): Promise<void> {
  const [flag] = await db.select().from(reportFlags).where(eq(reportFlags.id, String(flagId)));
  if (!flag) throw new Error("Flag not found");
  await db.update(reportFlags).set({ status: "approved" }).where(eq(reportFlags.id, String(flagId)));
  await db.update(reports).set({ status: "done" }).where(eq(reports.id, flag.reportId));
  await invalidateFlags();
  await cache.flush("reports:*");
}

export async function dismissFlag(flagId: string | number): Promise<void> {
  const [flag] = await db.select().from(reportFlags).where(eq(reportFlags.id, String(flagId)));
  if (!flag) throw new Error("Flag not found");
  await db.update(reportFlags).set({ status: "dismissed" }).where(eq(reportFlags.id, String(flagId)));
  await db.update(reports).set({ status: flag.preFlagStatus }).where(eq(reports.id, flag.reportId));
  await invalidateFlags();
  await cache.flush("reports:*");
}

export async function getCorruptionStats(): Promise<CorruptionStats> {
  const cached = await cache.get<CorruptionStats>(KEY.corruption());
  if (cached) return cached;
  const allReports = await db.select().from(reports);
  const allFlags = await db.select().from(reportFlags).where(eq(reportFlags.status, "pending"));
  const allBids = await db.select().from(bids);
  const flagCountMap = new Map<string, { count: number; categories: string[] }>();
  for (const f of allFlags) {
    if (!flagCountMap.has(f.reportId)) flagCountMap.set(f.reportId, { count: 0, categories: [] });
    const entry = flagCountMap.get(f.reportId)!;
    entry.count++;
    entry.categories.push(f.category);
  }
  const flaggedReports = allReports.filter(r => flagCountMap.has(r.id)).map(r => {
    const entry = flagCountMap.get(r.id)!;
    const freq: Record<string, number> = {};
    for (const c of entry.categories) freq[c] = (freq[c] || 0) + 1;
    return { report: r as any, flagCount: entry.count, topCategory: Object.entries(freq).sort(([, a], [, b]) => b - a)[0]?.[0] || "other" };
  }).sort((a, b) => b.flagCount - a.flagCount);
  const bidCountMap = new Map<string, number>();
  for (const b of allBids) bidCountMap.set(b.reportId, (bidCountMap.get(b.reportId) || 0) + 1);
  const singleBidContracts = allReports.filter(r => r.status !== "Budget Allocated" && r.contractorId).filter(r => (bidCountMap.get(r.id) || 0) === 1).map(r => ({ report: r as any, bidCount: 1 }));
  const directAssignments = allReports.filter(r => r.contractorId && (bidCountMap.get(r.id) || 0) === 0).map(r => ({ report: r as any }));
  const contractorConcentration = Array.from(allReports.filter(r => r.contractorId).reduce((map, r) => map.set(r.contractorId!, (map.get(r.contractorId!) || 0) + 1), new Map<string, number>()).entries()).map(([contractorId, count]) => ({ contractorId, contractorName: contractorId, count })).sort((a, b) => b.count - a.count);
  const totalReports = allReports.length || 1;
  const trustScore = Math.max(0, Math.min(100, 100 - (flaggedReports.length / totalReports) * 40 - (directAssignments.length / totalReports) * 30 - (singleBidContracts.length / totalReports) * 20));
  const result: CorruptionStats = { flaggedReports, singleBidContracts, directAssignments, contractorConcentration, trustScore: Math.round(trustScore) };
  await cache.set(KEY.corruption(), result, TTL.MEDIUM);
  return result;
}
