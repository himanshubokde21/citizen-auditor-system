import { db } from "../../db/database";
import { reports } from "@shared/models/reports";
import { feedbacks } from "@shared/models/feedback";
import { eq, desc, isNotNull, isNull, or, and } from "drizzle-orm";
import crypto from "crypto";
import { cache, TTL } from "../../cache/redis";
import type { Report, InsertReport, AssignContractorRequest, SubmitFeedbackRequest } from "@shared/models/reports";
import type { AllocateBudgetData, UpdateTranslationData } from "../../types/storage.types";

const REPORT_SENT_STATUS = "report Send";
const BUDGET_ALLOCATED_STATUS = "Budget Allocated";
const CONTRACTOR_SELECTED_STATUS = "Contractor Selected";
const FEEDBACK_STATUS = "feedback";

const KEY = {
  all: () => "reports:all",
  byId: (id: string | number) => `reports:id:${id}`,
  byUser: (uid: string) => `reports:user:${uid}`,
  contracts: () => "reports:contracts",
  latest: () => "reports:latest",
};

function invalidateAll() {
  return cache.flush("reports:*");
}

function calculateSeverityScore(report: Partial<InsertReport>): number {
  let score = 0;
  const impact = (report.estimatedImpact || "").toLowerCase();
  if (impact.includes("high")) score += 5;
  else if (impact.includes("medium")) score += 3;
  else if (impact.includes("low")) score += 1;
  const type = (report.complaintType || "").toLowerCase();
  if (type.includes("sewage") || type.includes("drainage")) score += 4;
  else if (type.includes("road") || type.includes("pothole") || type.includes("water")) score += 3;
  else if (type.includes("light") || type.includes("garbage")) score += 2;
  else score += 1;
  return score;
}

export async function getLatestReport(): Promise<Report | undefined> {
  const cached = await cache.get<Report>(KEY.latest());
  if (cached) return cached;
  const [latest] = await db.select().from(reports).orderBy(desc(reports.createdAt)).limit(1);
  if (latest) await cache.set(KEY.latest(), latest, TTL.SHORT);
  return latest;
}

export async function getAllReports(): Promise<Report[]> {
  const cached = await cache.get<Report[]>(KEY.all());
  if (cached) return cached;
  const result = await db.select().from(reports).orderBy(desc(reports.createdAt));
  await cache.set(KEY.all(), result, TTL.MEDIUM);
  return result;
}

export async function getReportsByUser(userId: string): Promise<Report[]> {
  const cached = await cache.get<Report[]>(KEY.byUser(userId));
  if (cached) return cached;
  const result = await db.select().from(reports)
    .where(or(eq(reports.citizenId, userId), eq(reports.contractorId, userId), eq(reports.adminId, userId)))
    .orderBy(desc(reports.createdAt));
  await cache.set(KEY.byUser(userId), result, TTL.MEDIUM);
  return result;
}

export async function getAvailableContracts(): Promise<Report[]> {
  const cached = await cache.get<Report[]>(KEY.contracts());
  if (cached) return cached;
  const result = await db.select().from(reports)
    .where(and(eq(reports.status, BUDGET_ALLOCATED_STATUS), isNotNull(reports.budget), isNull(reports.contractorId)))
    .orderBy(desc(reports.createdAt));
  await cache.set(KEY.contracts(), result, TTL.MEDIUM);
  return result;
}

export async function getReport(id: string | number): Promise<Report | undefined> {
  const reportId = String(id);
  const cached = await cache.get<Report>(KEY.byId(reportId));
  if (cached) return cached;
  const [report] = await db.select().from(reports).where(eq(reports.id, String(id)));
  if (report) await cache.set(KEY.byId(reportId), report, TTL.MEDIUM);
  return report;
}

export async function createReport(insertReport: InsertReport): Promise<Report> {
  const score = calculateSeverityScore(insertReport);
  const latest = await getLatestReport();
  const previousHash = latest?.currentHash || "0";
  const dataString = `${insertReport.area}${insertReport.complaintType}${insertReport.description}${insertReport.estimatedImpact}${score}${previousHash}`;
  const currentHash = crypto.createHash("sha256").update(dataString).digest("hex");

  const [report] = await db.insert(reports).values({
    ...insertReport,
    severityScore: score,
    previousHash,
    currentHash,
    status: REPORT_SENT_STATUS,
    latitude: (Math.random() * (35 - 8) + 8).toFixed(6),
    longitude: (Math.random() * (97 - 68) + 68).toFixed(6),
  }).returning();
  await invalidateAll();
  return report;
}

export async function updateReportStatus(id: string | number, status: string): Promise<Report> {
  const [updated] = await db.update(reports).set({ status: status as Report["status"] }).where(eq(reports.id, String(id))).returning();
  await invalidateAll();
  return updated;
}

export async function assignContractor(id: string | number, data: AssignContractorRequest): Promise<Report> {
  const updateData: Partial<typeof reports.$inferInsert> = {
    budget: data.budget || undefined,
    duration: data.duration || undefined,
    status: data.contractorId?.trim() ? CONTRACTOR_SELECTED_STATUS : BUDGET_ALLOCATED_STATUS,
  };
  if (data.contractorId?.trim()) updateData.contractorId = data.contractorId;
  const [updated] = await db.update(reports).set(updateData).where(eq(reports.id, String(id))).returning();
  await invalidateAll();
  return updated;
}

export async function allocateBudget(reportId: string | number, data: AllocateBudgetData): Promise<Report> {
  const [updated] = await db.update(reports).set({
    budget: data.finalBudget,
    duration: data.duration,
    status: BUDGET_ALLOCATED_STATUS,
  }).where(eq(reports.id, String(reportId))).returning();
  await invalidateAll();
  return updated;
}

export async function submitFeedback(id: string | number, data: SubmitFeedbackRequest & { citizenId?: string }): Promise<Report> {
  const [report] = await db.select().from(reports).where(eq(reports.id, String(id)));
  if (!report) throw new Error("Report not found");
  if (data.citizenId) {
    await db.insert(feedbacks).values({
      reportId: String(id),
      citizenId: data.citizenId,
      resolutionRating: data.rating,
      content: data.feedback,
      adminRating: data.rating,
    });
  }
  const [updated] = await db.update(reports).set({ status: FEEDBACK_STATUS }).where(eq(reports.id, String(id))).returning();
  await invalidateAll();
  return updated;
}

export async function updateReportTranslation(id: string | number, data: UpdateTranslationData): Promise<Report> {
  const [updated] = await db.update(reports)
    .set({ descriptionTranslated: data.descriptionTranslated, languageCode: data.languageCode })
    .where(eq(reports.id, String(id))).returning();
  await cache.del(KEY.byId(String(id)));
  return updated;
}

export async function updateProgress(reportId: string | number, contractorId: string, progressNote: string): Promise<Report> {
  const [report] = await db.select().from(reports).where(eq(reports.id, String(reportId)));
  if (!report || report.contractorId !== contractorId) throw new Error("Unauthorized or report not found");
  const [updated] = await db.update(reports).set({ status: progressNote === "done" ? "work done" : "work started" }).where(eq(reports.id, String(reportId))).returning();
  await invalidateAll();
  return updated;
}
