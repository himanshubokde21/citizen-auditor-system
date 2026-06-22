import { db } from "../../db";
import { reports } from "@shared/models/reports";
import { eq, desc, isNotNull, isNull, or, and } from "drizzle-orm";
import crypto from "crypto";
import type {
  Report, InsertReport,
  AssignContractorRequest, SubmitFeedbackRequest,
} from "@shared/models/reports";
import type { AllocateBudgetData, UpdateTranslationData } from "../../types/storage.types";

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
  const [latest] = await db.select().from(reports).orderBy(desc(reports.id)).limit(1);
  return latest;
}

export async function getAllReports(): Promise<Report[]> {
  return db.select().from(reports).orderBy(desc(reports.timestamp));
}

export async function getReportsByUser(userId: string): Promise<Report[]> {
  return db.select().from(reports)
    .where(or(eq(reports.userId, userId), eq(reports.contractorId, userId)))
    .orderBy(desc(reports.timestamp));
}

export async function getAvailableContracts(): Promise<Report[]> {
  return db.select().from(reports)
    .where(and(eq(reports.status, "Budget Allocated"), isNotNull(reports.budget), isNull(reports.contractorId)))
    .orderBy(desc(reports.timestamp));
}

export async function getReport(id: number): Promise<Report | undefined> {
  const [report] = await db.select().from(reports).where(eq(reports.id, id));
  return report;
}

export async function createReport(
  insertReport: InsertReport & {
    userId: string;
    previousHash?: string;
    currentHash?: string;
    descriptionOriginal?: string | null;
    descriptionTranslated?: string | null;
    languageCode?: string | null;
  }
): Promise<Report> {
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
    status: "Report Sent",
    latitude: (Math.random() * (35 - 8) + 8).toFixed(6) as any,
    longitude: (Math.random() * (97 - 68) + 68).toFixed(6) as any,
  }).returning();
  return report;
}

export async function updateReportStatus(id: number, status: string): Promise<Report> {
  const [updated] = await db.update(reports).set({ status }).where(eq(reports.id, id)).returning();
  return updated;
}

export async function assignContractor(id: number, data: AssignContractorRequest): Promise<Report> {
  const updateData: any = {
    budget: data.budget || undefined,
    duration: data.duration || undefined,
    requiredSkills: data.requiredSkills || undefined,
  };
  if (data.contractorId && data.contractorId.trim() !== "") {
    updateData.contractorId = data.contractorId;
    updateData.status = "Contractor Selected";
  } else {
    updateData.status = "Budget Allocated";
  }
  const [updated] = await db.update(reports).set(updateData).where(eq(reports.id, id)).returning();
  return updated;
}

export async function allocateBudget(reportId: number, data: AllocateBudgetData): Promise<Report> {
  const [updated] = await db.update(reports).set({
    budget: data.finalBudget,
    estimatedCost: data.estimatedCost,
    materialCost: data.materialCost,
    laborCost: data.laborCost,
    inflationPercentage: data.inflationPercentage,
    inflationStatus: data.inflationStatus,
    duration: data.duration,
    requiredSkills: data.requiredSkills,
    status: "Budget Allocated",
  }).where(eq(reports.id, reportId)).returning();
  return updated;
}

export async function submitFeedback(id: number, data: SubmitFeedbackRequest): Promise<Report> {
  const [updated] = await db.update(reports)
    .set({ citizenRating: data.rating, citizenFeedback: data.feedback, status: "Feedback Submitted" })
    .where(eq(reports.id, id)).returning();
  return updated;
}

export async function updateReportTranslation(id: number, data: UpdateTranslationData): Promise<Report> {
  const [updated] = await db.update(reports)
    .set({
      descriptionOriginal: data.descriptionOriginal,
      descriptionTranslated: data.descriptionTranslated,
      languageCode: data.languageCode,
    })
    .where(eq(reports.id, id)).returning();
  return updated;
}

export async function updateProgress(reportId: number, contractorId: string, progressNote: string): Promise<Report> {
  const [report] = await db.select().from(reports).where(eq(reports.id, reportId));
  if (!report || report.contractorId !== contractorId) throw new Error("Unauthorized or report not found");
  const [updated] = await db.update(reports).set({ progressNote }).where(eq(reports.id, reportId)).returning();
  return updated;
}
