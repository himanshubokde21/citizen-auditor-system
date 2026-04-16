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
  allocateBudget(reportId: number, data: {
    finalBudget: number;
    estimatedCost: number;
    materialCost: number;
    laborCost: number;
    inflationPercentage: number;
    inflationStatus: string;
    duration: string;
    requiredSkills: string;
  }): Promise<Report>;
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
  flagReport(reportId: number, userId: string, category: string, reason: string): Promise<{ flag: ReportFlag; inflationPct: number | null; blocked: boolean; blockReason?: string }>;
  hasUserFlaggedReport(reportId: number, userId: string): Promise<boolean>;
  getFlagCountsAll(): Promise<Record<number, number>>;
  getAllFlagsWithReports(): Promise<{ flag: ReportFlag; report: Report }[]>;
  approveFlag(flagId: number): Promise<void>;
  dismissFlag(flagId: number): Promise<void>;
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

  async allocateBudget(reportId: number, data: {
    finalBudget: number;
    estimatedCost: number;
    materialCost: number;
    laborCost: number;
    inflationPercentage: number;
    inflationStatus: string;
    duration: string;
    requiredSkills: string;
  }): Promise<Report> {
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

    // Fetch current report to access stored AI estimate
    const [currentReport] = await db.select().from(reports).where(eq(reports.id, bid.reportId));

    // Recalculate inflation based on the stored AI estimate vs the contractor's bid
    const estimatedCost = currentReport?.estimatedCost ?? null;
    let inflationPercentage: number | null = null;
    let inflationStatus: string | null = null;
    if (estimatedCost != null && estimatedCost > 0) {
      inflationPercentage = ((bid.bidAmount - estimatedCost) / estimatedCost) * 100;
      inflationStatus = inflationPercentage > 10 ? "Under Investigation" : "Normal";
    }

    const updateData: any = {
      contractorId: bid.contractorId,
      budget: bid.bidAmount,
      duration: bid.completionTime,
      status: "Contractor Selected",
    };
    if (inflationPercentage !== null) updateData.inflationPercentage = inflationPercentage;
    if (inflationStatus !== null) updateData.inflationStatus = inflationStatus;

    const [updated] = await db.update(reports)
      .set(updateData)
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

  // Parse "2 weeks", "1 month", "10 days" etc. into number of days
  private parseDurationDays(duration: string | null): number {
    if (!duration) return 30;
    const s = duration.toLowerCase().trim();
    const num = parseFloat(s);
    if (isNaN(num)) return 30;
    if (s.includes("month")) return Math.round(num * 30);
    if (s.includes("week")) return Math.round(num * 7);
    if (s.includes("day")) return Math.round(num);
    return 30;
  }

  private addDays(date: Date, days: number): string {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d.toISOString().split("T")[0];
  }

  private toDateStr(d: Date | string): string {
    return new Date(d).toISOString().split("T")[0];
  }

  private buildRow(
    r: {
      id: number; projectName: string; department: string;
      contractorId: string | null; adminId: string | null;
      estimatedBudget: number; finalCost: number | null;
      startDate: string; expectedCompletionDate: string;
      actualCompletionDate: string | null;
      contractorName: string; adminName: string;
      reportStatus?: string | null;
      aiEstimatedCost?: number | null;
      materialCost?: number | null;
      laborCost?: number | null;
      storedInflationPct?: number | null;
      inflationStatus?: string | null;
      adminBudget?: number | null;
    }
  ): TransparencyProjectRow {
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
      ...r,
      inflationPct,
      delayDays,
      reportStatus: r.reportStatus ?? null,
      aiEstimatedCost: r.aiEstimatedCost ?? null,
      materialCost: r.materialCost ?? null,
      laborCost: r.laborCost ?? null,
      storedInflationPct: r.storedInflationPct ?? null,
      inflationStatus: r.inflationStatus ?? null,
      adminBudget: r.adminBudget ?? null,
    };
  }

  async getTransparencyProjects(): Promise<TransparencyProjectRow[]> {
    // ── Part 1: static transparency_projects table ────────────────────────────
    const contractors = alias(users, "contractors");
    const admins = alias(users, "admins");

    const staticRows = await db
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

    const staticResult: TransparencyProjectRow[] = staticRows.map(r =>
      this.buildRow({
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
      })
    );

    // ── Part 2: real reports that have a budget + assigned contractor ─────────
    const REAL_PROJECT_STATUSES = [
      "Budget Allocated", "Contractor Selected", "Work Started",
      "Work Completed", "Feedback Submitted",
      "Under Investigation", "Cancelled",
    ];

    const contractorAlias = alias(users, "rpt_contractor");
    const reportRows = await db
      .select({
        id: reports.id,
        area: reports.area,
        complaintType: reports.complaintType,
        budget: reports.budget,
        duration: reports.duration,
        status: reports.status,
        contractorId: reports.contractorId,
        timestamp: reports.timestamp,
        contractorFirstName: contractorAlias.firstName,
        contractorLastName: contractorAlias.lastName,
        contractorEmail: contractorAlias.email,
        estimatedCost: reports.estimatedCost,
        materialCost: reports.materialCost,
        laborCost: reports.laborCost,
        inflationPercentage: reports.inflationPercentage,
        inflationStatus: reports.inflationStatus,
      })
      .from(reports)
      .leftJoin(contractorAlias, eq(reports.contractorId, contractorAlias.id))
      .where(and(isNotNull(reports.budget), isNotNull(reports.contractorId)));

    // Get accepted bids to use bidAmount as finalCost
    const acceptedBids = await db
      .select({ reportId: bids.reportId, bidAmount: bids.bidAmount })
      .from(bids)
      .where(eq(bids.status, "accepted"));
    const bidMap = new Map<number, number>(acceptedBids.map(b => [b.reportId, b.bidAmount]));

    // Dept mapping from complaint type
    const deptMap: Record<string, string> = {
      "broken road": "Public Works", "pothole": "Public Works",
      "water leakage": "Water Supply", "pipeline": "Water Supply",
      "garbage": "Sanitation", "sewage": "Sanitation", "drainage": "Sanitation",
      "street light": "Electrical", "electricity": "Electrical",
      "graffiti": "Heritage Conservation", "broken bench": "Parks & Recreation",
    };
    const getDept = (type: string) => {
      const t = type.toLowerCase();
      for (const [key, val] of Object.entries(deptMap)) {
        if (t.includes(key)) return val;
      }
      return "Municipal Services";
    };

    const COMPLETED = new Set(["Work Completed", "Feedback Submitted"]);
    const REAL_SET = new Set(REAL_PROJECT_STATUSES);

    // Use offset IDs (10000+) to avoid clash with static projects
    const reportResult: TransparencyProjectRow[] = reportRows
      .filter(r => REAL_SET.has(r.status))
      .map(r => {
        const startDate = this.toDateStr(r.timestamp);
        const durationDays = this.parseDurationDays(r.duration);
        const expectedCompletionDate = this.addDays(r.timestamp, durationDays);
        const actualCompletionDate = COMPLETED.has(r.status) ? this.addDays(r.timestamp, durationDays) : null;
        const finalCost = bidMap.get(r.id) ?? null;
        const contractorName = [r.contractorFirstName, r.contractorLastName].filter(Boolean).join(" ") || r.contractorEmail || "N/A";

        // Use AI estimated cost as the transparency "estimatedBudget" baseline if available,
        // otherwise fall back to the admin-set budget
        const aiBase = r.estimatedCost ?? r.budget!;

        return this.buildRow({
          id: 10000 + r.id,
          projectName: `${r.area} – ${r.complaintType}`,
          department: getDept(r.complaintType),
          contractorId: r.contractorId,
          adminId: null,
          estimatedBudget: aiBase,
          finalCost,
          startDate,
          expectedCompletionDate,
          actualCompletionDate,
          contractorName,
          adminName: "City Administration",
          reportStatus: r.status,
          aiEstimatedCost: r.estimatedCost ?? null,
          materialCost: r.materialCost ?? null,
          laborCost: r.laborCost ?? null,
          storedInflationPct: r.inflationPercentage ?? null,
          inflationStatus: r.inflationStatus ?? null,
          adminBudget: r.budget ?? null,
        });
      });

    return [...staticResult, ...reportResult];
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

  async flagReport(reportId: number, userId: string, category: string, reason: string): Promise<{ flag: ReportFlag; inflationPct: number | null; blocked: boolean; blockReason?: string }> {
    const report = await this.getReport(reportId);
    if (!report) throw new Error("Report not found");

    // Compute inflation if budget + accepted bid are available
    let inflationPct: number | null = null;
    if (report.budget) {
      const [acceptedBid] = await db.select().from(bids)
        .where(and(eq(bids.reportId, reportId), eq(bids.status, "accepted")));
      if (acceptedBid) {
        inflationPct = ((acceptedBid.bidAmount - report.budget) / report.budget) * 100;
        // Block flag if inflation is 10% or less
        if (inflationPct <= 10) {
          return { flag: {} as ReportFlag, inflationPct, blocked: true, blockReason: `Budget inflation is only ${inflationPct.toFixed(1)}% — flags require >10% inflation to proceed.` };
        }
      }
    }

    const preFlagStatus = report.status;
    const [flag] = await db.insert(reportFlags).values({
      reportId, userId, category, reason,
      status: "pending",
      inflationPct,
      preFlagStatus,
    }).returning();

    // Advance report to "Under Investigation"
    await db.update(reports).set({ status: "Under Investigation" }).where(eq(reports.id, reportId));

    return { flag, inflationPct, blocked: false };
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

  async approveFlag(flagId: number): Promise<void> {
    const [flag] = await db.select().from(reportFlags).where(eq(reportFlags.id, flagId));
    if (!flag) throw new Error("Flag not found");
    await db.update(reportFlags).set({ status: "approved" }).where(eq(reportFlags.id, flagId));
    await db.update(reports).set({ status: "Cancelled" }).where(eq(reports.id, flag.reportId));
  }

  async dismissFlag(flagId: number): Promise<void> {
    const [flag] = await db.select().from(reportFlags).where(eq(reportFlags.id, flagId));
    if (!flag) throw new Error("Flag not found");
    await db.update(reportFlags).set({ status: "dismissed" }).where(eq(reportFlags.id, flagId));
    // Restore report to pre-flag status
    const restoreStatus = flag.preFlagStatus ?? "Admin Verified";
    await db.update(reports).set({ status: restoreStatus }).where(eq(reports.id, flag.reportId));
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
