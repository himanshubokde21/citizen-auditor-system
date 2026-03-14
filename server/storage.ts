import { db } from "./db";
import {
  reports, bids, reportFlags,
  type Report, type InsertReport, type Bid, type BidWithContractor,
  type UpdateReportStatusRequest, type AssignContractorRequest, type SubmitFeedbackRequest,
  userProfiles, type UserProfile,
  transparencyProjects, type TransparencyProject, type InsertTransparencyProject,
  type TransparencyProjectRow, type ContractorStats, type AdminStats,
  type ReportFlag,
} from "@shared/schema";
import { users } from "@shared/models/auth";
import { eq, desc, isNull, isNotNull, or, and, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import crypto from "crypto";

export type CorruptionStats = {
  flaggedReports: { report: Report; flagCount: number; topCategory: string }[];
  singleBidContracts: { report: Report; bidCount: number }[];
  directAssignments: { report: Report }[];
  contractorConcentration: { contractorId: string; contractorName: string; count: number }[];
  trustScore: number;
};

export interface IStorage {
  getUserProfile(userId: string): Promise<UserProfile | undefined>;
  setUserProfileRole(userId: string, role: string): Promise<UserProfile>;
  clearUserProfileRole(userId: string): Promise<void>;

  getAllReports(): Promise<Report[]>;
  getReportsByUser(userId: string): Promise<Report[]>;
  getAvailableContracts(): Promise<Report[]>;
  getReport(id: number): Promise<Report | undefined>;
  createReport(report: InsertReport & {
    userId: string;
    previousHash?: string;
    currentHash?: string;
    descriptionOriginal?: string | null;
    descriptionTranslated?: string | null;
    languageCode?: string | null;
  }): Promise<Report>;
  updateReportStatus(id: number, status: string): Promise<Report>;
  assignContractor(id: number, data: AssignContractorRequest): Promise<Report>;
  submitFeedback(id: number, data: SubmitFeedbackRequest): Promise<Report>;
  updateReportTranslation(id: number, data: { descriptionOriginal: string; descriptionTranslated: string; languageCode: string }): Promise<Report>;
  updateProgress(reportId: number, contractorId: string, progressNote: string): Promise<Report>;

  // Bids
  submitBid(data: { reportId: number; contractorId: string; bidAmount: number; completionTime: string; notes?: string }): Promise<Bid>;
  getBidsForReport(reportId: number): Promise<BidWithContractor[]>;
  getMyBids(contractorId: string): Promise<(Bid & { report: Report })[]>;
  getExistingBid(reportId: number, contractorId: string): Promise<Bid | undefined>;
  acceptBid(bidId: number): Promise<Report>;

  getLatestReport(): Promise<Report | undefined>;

  // Transparency
  getTransparencyProjects(): Promise<TransparencyProjectRow[]>;
  getTransparencyContractorStats(): Promise<ContractorStats[]>;
  getTransparencyAdminStats(): Promise<AdminStats[]>;
  seedTransparencyProjects(projects: InsertTransparencyProject[]): Promise<void>;

  // Whistleblower / Flags
  flagReport(reportId: number, userId: string, category: string, reason: string): Promise<ReportFlag>;
  hasUserFlaggedReport(reportId: number, userId: string): Promise<boolean>;
  getFlagCountsAll(): Promise<Record<number, number>>;
  getAllFlagsWithReports(): Promise<{ flag: ReportFlag; report: Report }[]>;
  getCorruptionStats(): Promise<CorruptionStats>;
}

export class DatabaseStorage implements IStorage {
  async getUserProfile(userId: string): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId));
    return profile;
  }

  async setUserProfileRole(userId: string, role: string): Promise<UserProfile> {
    const [existing] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId));
    if (existing) {
      const [profile] = await db.update(userProfiles).set({ role }).where(eq(userProfiles.userId, userId)).returning();
      return profile;
    } else {
      const [profile] = await db.insert(userProfiles).values({ userId, role }).returning();
      return profile;
    }
  }

  async clearUserProfileRole(userId: string): Promise<void> {
    await db.delete(userProfiles).where(eq(userProfiles.userId, userId));
  }

  async getAllReports(): Promise<Report[]> {
    return await db.select().from(reports).orderBy(desc(reports.timestamp));
  }

  async getReportsByUser(userId: string): Promise<Report[]> {
    return await db.select().from(reports)
      .where(or(eq(reports.userId, userId), eq(reports.contractorId, userId)))
      .orderBy(desc(reports.timestamp));
  }

  async getAvailableContracts(): Promise<Report[]> {
    return await db.select().from(reports)
      .where(and(eq(reports.status, "Budget Allocated"), isNotNull(reports.budget), isNull(reports.contractorId)))
      .orderBy(desc(reports.timestamp));
  }

  async getReport(id: number): Promise<Report | undefined> {
    const [report] = await db.select().from(reports).where(eq(reports.id, id));
    return report;
  }

  async getLatestReport(): Promise<Report | undefined> {
    const [latest] = await db.select().from(reports).orderBy(desc(reports.id)).limit(1);
    return latest;
  }

  async createReport(insertReport: InsertReport & { userId: string }): Promise<Report> {
    const score = calculateSeverityScore(insertReport);
    const latest = await this.getLatestReport();
    const previousHash = latest?.currentHash || "0";
    const dataString = `${insertReport.area}${insertReport.complaintType}${insertReport.description}${insertReport.estimatedImpact}${score}${previousHash}`;
    const currentHash = crypto.createHash('sha256').update(dataString).digest('hex');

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

  async updateReportStatus(id: number, status: string): Promise<Report> {
    const [updated] = await db.update(reports).set({ status }).where(eq(reports.id, id)).returning();
    return updated;
  }

  async assignContractor(id: number, data: AssignContractorRequest): Promise<Report> {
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

  async submitFeedback(id: number, data: SubmitFeedbackRequest): Promise<Report> {
    const [updated] = await db.update(reports)
      .set({ citizenRating: data.rating, citizenFeedback: data.feedback, status: "Feedback Submitted" })
      .where(eq(reports.id, id)).returning();
    return updated;
  }

  async updateReportTranslation(id: number, data: { descriptionOriginal: string; descriptionTranslated: string; languageCode: string }): Promise<Report> {
    const [updated] = await db.update(reports)
      .set({ descriptionOriginal: data.descriptionOriginal, descriptionTranslated: data.descriptionTranslated, languageCode: data.languageCode })
      .where(eq(reports.id, id)).returning();
    return updated;
  }

  async updateProgress(reportId: number, contractorId: string, progressNote: string): Promise<Report> {
    const [report] = await db.select().from(reports).where(eq(reports.id, reportId));
    if (!report || report.contractorId !== contractorId) {
      throw new Error("Unauthorized or report not found");
    }
    const [updated] = await db.update(reports)
      .set({ progressNote })
      .where(eq(reports.id, reportId)).returning();
    return updated;
  }

  // ---- Bids ----

  async submitBid(data: { reportId: number; contractorId: string; bidAmount: number; completionTime: string; notes?: string }): Promise<Bid> {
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

  async getBidsForReport(reportId: number): Promise<BidWithContractor[]> {
    const rows = await db
      .select({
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

  async getMyBids(contractorId: string): Promise<(Bid & { report: Report })[]> {
    const myBids = await db.select().from(bids).where(eq(bids.contractorId, contractorId)).orderBy(desc(bids.timestamp));
    const result: (Bid & { report: Report })[] = [];
    for (const bid of myBids) {
      const [report] = await db.select().from(reports).where(eq(reports.id, bid.reportId));
      if (report) result.push({ ...bid, report });
    }
    return result;
  }

  async getExistingBid(reportId: number, contractorId: string): Promise<Bid | undefined> {
    const [bid] = await db.select().from(bids)
      .where(and(eq(bids.reportId, reportId), eq(bids.contractorId, contractorId)));
    return bid;
  }

  async acceptBid(bidId: number): Promise<Report> {
    const [bid] = await db.select().from(bids).where(eq(bids.id, bidId));
    if (!bid) throw new Error("Bid not found");

    // Mark this bid accepted
    await db.update(bids).set({ status: "accepted" }).where(eq(bids.id, bidId));

    // Reject all other bids for this report
    await db.update(bids)
      .set({ status: "rejected" })
      .where(and(eq(bids.reportId, bid.reportId), eq(bids.status, "pending")));

    // Assign contractor and update report
    const [updated] = await db.update(reports)
      .set({
        contractorId: bid.contractorId,
        budget: bid.bidAmount,
        duration: bid.completionTime,
        status: "Contractor Selected",
      })
      .where(eq(reports.id, bid.reportId))
      .returning();

    return updated;
  }

  // ---- Transparency ----

  async seedTransparencyProjects(projects: InsertTransparencyProject[]): Promise<void> {
    const [existing] = await db.select().from(transparencyProjects).limit(1);
    if (existing) return;
    for (const p of projects) {
      await db.insert(transparencyProjects).values(p);
    }
  }

  async getTransparencyProjects(): Promise<TransparencyProjectRow[]> {
    const contractors = alias(users, "contractors");
    const admins = alias(users, "admins");

    const rows = await db
      .select({
        id: transparencyProjects.id,
        projectName: transparencyProjects.projectName,
        department: transparencyProjects.department,
        contractorId: transparencyProjects.contractorId,
        adminId: transparencyProjects.adminId,
        estimatedBudget: transparencyProjects.estimatedBudget,
        finalCost: transparencyProjects.finalCost,
        startDate: transparencyProjects.startDate,
        expectedCompletionDate: transparencyProjects.expectedCompletionDate,
        actualCompletionDate: transparencyProjects.actualCompletionDate,
        contractorFirstName: contractors.firstName,
        contractorLastName: contractors.lastName,
        contractorEmail: contractors.email,
        adminFirstName: admins.firstName,
        adminLastName: admins.lastName,
        adminEmail: admins.email,
      })
      .from(transparencyProjects)
      .leftJoin(contractors, eq(transparencyProjects.contractorId, contractors.id))
      .leftJoin(admins, eq(transparencyProjects.adminId, admins.id));

    return rows.map(r => {
      const inflationPct = r.finalCost != null
        ? ((r.finalCost - r.estimatedBudget) / r.estimatedBudget) * 100
        : null;
      const delayDays = r.actualCompletionDate
        ? Math.round(
            (new Date(r.actualCompletionDate).getTime() - new Date(r.expectedCompletionDate).getTime())
            / (1000 * 60 * 60 * 24)
          )
        : null;
      return {
        id: r.id,
        projectName: r.projectName,
        department: r.department,
        contractorId: r.contractorId,
        adminId: r.adminId,
        estimatedBudget: r.estimatedBudget,
        finalCost: r.finalCost,
        startDate: r.startDate,
        expectedCompletionDate: r.expectedCompletionDate,
        actualCompletionDate: r.actualCompletionDate,
        contractorName: [r.contractorFirstName, r.contractorLastName].filter(Boolean).join(" ") || r.contractorEmail || "N/A",
        adminName: [r.adminFirstName, r.adminLastName].filter(Boolean).join(" ") || r.adminEmail || "N/A",
        inflationPct,
        delayDays,
      };
    });
  }

  async getTransparencyContractorStats(): Promise<ContractorStats[]> {
    const projects = await this.getTransparencyProjects();
    const map = new Map<string, { name: string; rows: TransparencyProjectRow[] }>();
    for (const p of projects) {
      if (!p.contractorId) continue;
      if (!map.has(p.contractorId)) map.set(p.contractorId, { name: p.contractorName, rows: [] });
      map.get(p.contractorId)!.rows.push(p);
    }
    return Array.from(map.entries()).map(([id, { name, rows }]) => {
      const withDelay = rows.filter(r => r.delayDays != null);
      const withInflation = rows.filter(r => r.inflationPct != null);
      return {
        contractorId: id,
        contractorName: name,
        totalProjects: rows.length,
        avgDelayDays: withDelay.length ? withDelay.reduce((s, r) => s + r.delayDays!, 0) / withDelay.length : 0,
        avgInflationPct: withInflation.length ? withInflation.reduce((s, r) => s + r.inflationPct!, 0) / withInflation.length : 0,
      };
    });
  }

  async getTransparencyAdminStats(): Promise<AdminStats[]> {
    const projects = await this.getTransparencyProjects();
    const map = new Map<string, { name: string; rows: TransparencyProjectRow[] }>();
    for (const p of projects) {
      if (!p.adminId) continue;
      if (!map.has(p.adminId)) map.set(p.adminId, { name: p.adminName, rows: [] });
      map.get(p.adminId)!.rows.push(p);
    }
    return Array.from(map.entries()).map(([id, { name, rows }]) => {
      const withDelay = rows.filter(r => r.delayDays != null);
      const withInflation = rows.filter(r => r.inflationPct != null);
      return {
        adminId: id,
        adminName: name,
        supervisedProjects: rows.length,
        avgDelayDays: withDelay.length ? withDelay.reduce((s, r) => s + r.delayDays!, 0) / withDelay.length : 0,
        avgInflationPct: withInflation.length ? withInflation.reduce((s, r) => s + r.inflationPct!, 0) / withInflation.length : 0,
      };
    });
  }

  // ---- Whistleblower Flags ----

  async flagReport(reportId: number, userId: string, category: string, reason: string): Promise<ReportFlag> {
    const [flag] = await db.insert(reportFlags).values({ reportId, userId, category, reason }).returning();
    return flag;
  }

  async hasUserFlaggedReport(reportId: number, userId: string): Promise<boolean> {
    const [row] = await db.select().from(reportFlags)
      .where(and(eq(reportFlags.reportId, reportId), eq(reportFlags.userId, userId)));
    return !!row;
  }

  async getFlagCountsAll(): Promise<Record<number, number>> {
    const rows = await db
      .select({ reportId: reportFlags.reportId, count: sql<number>`cast(count(*) as int)` })
      .from(reportFlags)
      .groupBy(reportFlags.reportId);
    const result: Record<number, number> = {};
    for (const row of rows) result[row.reportId] = row.count;
    return result;
  }

  async getAllFlagsWithReports(): Promise<{ flag: ReportFlag; report: Report }[]> {
    const allFlags = await db.select().from(reportFlags).orderBy(desc(reportFlags.timestamp));
    const result: { flag: ReportFlag; report: Report }[] = [];
    for (const flag of allFlags) {
      const [report] = await db.select().from(reports).where(eq(reports.id, flag.reportId));
      if (report) result.push({ flag, report });
    }
    return result;
  }

  async getCorruptionStats(): Promise<CorruptionStats> {
    const allReports = await this.getAllReports();
    const allBids = await db.select().from(bids);
    const flagCounts = await this.getFlagCountsAll();

    // Group bids by reportId
    const bidsByReport: Record<number, typeof allBids> = {};
    for (const bid of allBids) {
      if (!bidsByReport[bid.reportId]) bidsByReport[bid.reportId] = [];
      bidsByReport[bid.reportId].push(bid);
    }

    // Flag top categories per report
    const flagCategories = await db.select({
      reportId: reportFlags.reportId,
      category: reportFlags.category,
      cnt: sql<number>`cast(count(*) as int)`,
    }).from(reportFlags).groupBy(reportFlags.reportId, reportFlags.category);

    const topCatByReport: Record<number, string> = {};
    const catGrouped: Record<number, { category: string; cnt: number }[]> = {};
    for (const row of flagCategories) {
      if (!catGrouped[row.reportId]) catGrouped[row.reportId] = [];
      catGrouped[row.reportId].push({ category: row.category, cnt: row.cnt });
    }
    for (const [rId, cats] of Object.entries(catGrouped)) {
      cats.sort((a, b) => b.cnt - a.cnt);
      topCatByReport[Number(rId)] = cats[0].category;
    }

    // Flagged reports (any flags)
    const flaggedReports = allReports
      .filter(r => (flagCounts[r.id] || 0) > 0)
      .sort((a, b) => (flagCounts[b.id] || 0) - (flagCounts[a.id] || 0))
      .map(r => ({
        report: r,
        flagCount: flagCounts[r.id] || 0,
        topCategory: topCatByReport[r.id] || "other",
      }));

    // Single-bid contracts: contractor assigned, exactly 1 bid
    const singleBidContracts = allReports
      .filter(r => r.contractorId && (bidsByReport[r.id]?.length || 0) === 1)
      .map(r => ({ report: r, bidCount: 1 }));

    // Direct assignments: contractor assigned, 0 bids (admin skipped marketplace)
    const directAssignments = allReports
      .filter(r => r.contractorId && (bidsByReport[r.id]?.length || 0) === 0)
      .map(r => ({ report: r }));

    // Contractor concentration: frequency of assigned contractor
    const contractorFreq: Record<string, number> = {};
    for (const r of allReports) {
      if (r.contractorId) contractorFreq[r.contractorId] = (contractorFreq[r.contractorId] || 0) + 1;
    }

    // Get contractor names
    const contractorConcentration: { contractorId: string; contractorName: string; count: number }[] = [];
    const sortedContractors = Object.entries(contractorFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    for (const [cId, count] of sortedContractors) {
      const [user] = await db.select().from(users).where(eq(users.id, cId));
      const name = user
        ? [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email || cId
        : cId;
      contractorConcentration.push({ contractorId: cId, contractorName: name, count });
    }

    // Trust Score calculation:
    // Resolution rate (40): % completed
    // Low flag rate (30): % unflagged
    // Bid competition (30): avg bids per assigned contract
    const completed = allReports.filter(r => r.status === "Work Completed" || r.status === "Feedback Submitted").length;
    const resolutionRate = allReports.length > 0 ? (completed / allReports.length) * 40 : 0;

    const totalFlagged = Object.keys(flagCounts).length;
    const lowFlagRate = allReports.length > 0 ? (1 - totalFlagged / allReports.length) * 30 : 30;

    const assignedWithBids = allReports.filter(r => r.contractorId && (bidsByReport[r.id]?.length || 0) > 0);
    const avgBids = assignedWithBids.length > 0
      ? assignedWithBids.reduce((s, r) => s + (bidsByReport[r.id]?.length || 0), 0) / assignedWithBids.length
      : 0;
    const bidCompetition = Math.min(avgBids / 3, 1) * 30;

    const trustScore = Math.round(resolutionRate + lowFlagRate + bidCompetition);

    return { flaggedReports, singleBidContracts, directAssignments, contractorConcentration, trustScore };
  }
}

export const storage = new DatabaseStorage();

function calculateSeverityScore(report: InsertReport): number {
  let score = 10;
  const content = `${report.complaintType} ${report.description}`.toLowerCase();

  if (content.includes('collapse') || content.includes('danger') || content.includes('hazardous')) score += 60;
  else if (content.includes('sewage') || content.includes('contamination') || content.includes('overflow')) score += 50;

  if (content.includes('broken') || content.includes('pothole') || content.includes('leakage')) score += 30;
  else if (content.includes('garbage') || content.includes('waste')) score += 20;

  if (content.includes('delay') || content.includes('slow') || content.includes('noise')) score += 10;

  const impact = report.estimatedImpact.toLowerCase();
  if (impact.includes('high') || impact.includes('critical')) score += 30;
  else if (impact.includes('medium') || impact.includes('moderate')) score += 15;
  else if (impact.includes('low')) score += 5;

  return Math.min(score, 100);
}
