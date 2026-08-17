import { db } from "../../db/database";
import { reports } from "@shared/models/reports";
import { admins, citizens, contractors } from "@shared/models/auth";
import { feedbacks } from "@shared/models/feedback";
import { eq, desc, isNotNull, isNull, or, and } from "drizzle-orm";
import crypto from "crypto";
import { cache, TTL } from "../../cache/redis";
import type { Report, InsertReport, AssignContractorRequest, SubmitFeedbackRequest } from "@shared/models/reports";
import type { AllocateBudgetData, UpdateTranslationData } from "../../types/storage.types";
import { toDbReportStatus, toDisplayReport, toDisplayReports } from "../report-status.service";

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
  if (latest) await cache.set(KEY.latest(), toDisplayReport(latest), TTL.SHORT);
  return latest ? toDisplayReport(latest) : undefined;
}

export async function getAllReports(): Promise<Report[]> {
  const cached = await cache.get<Report[]>(KEY.all());
  if (cached) return cached;
  const result = toDisplayReports(await db.select().from(reports).orderBy(desc(reports.createdAt)));
  await cache.set(KEY.all(), result, TTL.MEDIUM);
  return result;
}

export async function getReportsByUser(userId: string): Promise<Report[]> {
  const cached = await cache.get<Report[]>(KEY.byUser(userId));
  if (cached) return cached;

  const [citizen] = await db.select().from(citizens).where(eq(citizens.userId, userId)).limit(1);
  const [contractor] = await db.select().from(contractors).where(eq(contractors.userId, userId)).limit(1);
  const [admin] = await db.select().from(admins).where(eq(admins.userId, userId)).limit(1);

  const filters: ReturnType<typeof eq>[] = [];
  if (citizen) filters.push(eq(reports.citizenId, citizen.id));
  if (contractor) filters.push(eq(reports.contractorId, contractor.id));
  if (admin) filters.push(eq(reports.adminId, admin.id));

  if (filters.length === 0) return [];

  const result = toDisplayReports(await db.select().from(reports)
    .where(or(...filters))
    .orderBy(desc(reports.createdAt)));
  await cache.set(KEY.byUser(userId), result, TTL.MEDIUM);
  return result;
}

export async function getAvailableContracts(): Promise<Report[]> {
  const cached = await cache.get<Report[]>(KEY.contracts());
  if (cached) return cached;
  const result = toDisplayReports(await db.select().from(reports)
    .where(and(eq(reports.status, BUDGET_ALLOCATED_STATUS), isNotNull(reports.budget), isNull(reports.contractorId)))
    .orderBy(desc(reports.createdAt)));
  await cache.set(KEY.contracts(), result, TTL.MEDIUM);
  return result;
}

export async function getReport(id: string | number): Promise<Report | undefined> {
  const reportId = String(id);
  const cached = await cache.get<Report>(KEY.byId(reportId));
  if (cached) return cached;
  const [report] = await db.select().from(reports).where(eq(reports.id, String(id)));
  if (report) await cache.set(KEY.byId(reportId), toDisplayReport(report), TTL.MEDIUM);
  return report ? toDisplayReport(report) : undefined;
}

type CreateReportInput = Pick<InsertReport, "area" | "complaintType" | "description" | "estimatedImpact"> & {
  userId: string;
  descriptionOriginal?: string;
  descriptionTranslated?: string | null;
  languageCode?: string | null;
};

async function getCitizenIdForUser(userId: string): Promise<string> {
  const [citizen] = await db.select().from(citizens).where(eq(citizens.userId, userId)).limit(1);
  if (!citizen) throw new Error("Citizen profile not found for current user");
  return citizen.id;
}

async function getDefaultAdminId(): Promise<string> {
  const [admin] = await db.select().from(admins).limit(1);
  if (!admin) throw new Error("No admin available to receive reports");
  return admin.id;
}

export async function createReport(insertReport: CreateReportInput): Promise<Report> {
  const score = calculateSeverityScore(insertReport);
  const citizenId = await getCitizenIdForUser(insertReport.userId);
  const adminId = await getDefaultAdminId();
  const latest = await getLatestReport();
  const previousHash = latest?.currentHash || "0";
  const dataString = `${insertReport.area}${insertReport.complaintType}${insertReport.description}${insertReport.estimatedImpact}${score}${previousHash}`;
  const currentHash = crypto.createHash("sha256").update(dataString).digest("hex");

  const [report] = await db.insert(reports).values({
    citizenId,
    adminId,
    area: insertReport.area,
    complaintType: insertReport.complaintType,
    description: insertReport.description,
    estimatedImpact: insertReport.estimatedImpact,
    descriptionTranslated: insertReport.descriptionTranslated ?? null,
    languageCode: insertReport.languageCode ?? null,
    severityScore: score,
    previousHash,
    currentHash,
    status: REPORT_SENT_STATUS,
    latitude: (Math.random() * (35 - 8) + 8).toFixed(6),
    longitude: (Math.random() * (97 - 68) + 68).toFixed(6),
  }).returning();
  await invalidateAll();
  return toDisplayReport(report);
}

export async function updateReportStatus(id: string | number, status: string): Promise<Report> {
  const [updated] = await db.update(reports).set({ status: toDbReportStatus(status) }).where(eq(reports.id, String(id))).returning();
  await invalidateAll();
  return toDisplayReport(updated);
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
  return toDisplayReport(updated);
}

export async function allocateBudget(reportId: string | number, data: AllocateBudgetData): Promise<Report> {
  const [updated] = await db.update(reports).set({
    budget: data.finalBudget,
    duration: data.duration,
    status: BUDGET_ALLOCATED_STATUS,
  }).where(eq(reports.id, String(reportId))).returning();
  await invalidateAll();
  return toDisplayReport(updated);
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
  return toDisplayReport(updated);
}

export async function updateReportTranslation(id: string | number, data: UpdateTranslationData): Promise<Report> {
  const [updated] = await db.update(reports)
    .set({ descriptionTranslated: data.descriptionTranslated, languageCode: data.languageCode })
    .where(eq(reports.id, String(id))).returning();
  await cache.del(KEY.byId(String(id)));
  return toDisplayReport(updated);
}

export async function updateProgress(reportId: string | number, contractorId: string, progressNote: string): Promise<Report> {
  const [report] = await db.select().from(reports).where(eq(reports.id, String(reportId)));
  if (!report || report.contractorId !== contractorId) throw new Error("Unauthorized or report not found");
  const [updated] = await db.update(reports).set({ status: progressNote === "done" ? "work done" : "work started" }).where(eq(reports.id, String(reportId))).returning();
  await invalidateAll();
  return toDisplayReport(updated);
}
