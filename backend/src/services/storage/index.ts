import { db } from "../../db/database";
import { eq } from "drizzle-orm";
import { users, contractors, type User } from "@shared/models/auth";
import type { Report, InsertReport, AssignContractorRequest, SubmitFeedbackRequest } from "@shared/models/reports";
import type { Bid, BidWithContractor } from "@shared/models/bids";
import type { InsertTransparencyProject, TransparencyProjectRow, ContractorStats, AdminStats } from "@shared/models/transparency-projects";
import type { ReportFlag } from "@shared/models/report-flags";
import type { AllocateBudgetData, SubmitBidData, UpdateTranslationData, CorruptionStats } from "../../types/storage.types";

import * as reportsStorage from "./reports.storage";
import * as bidsStorage from "./bids.storage";
import * as transparencyStorage from "./transparency.storage";
import * as flagsStorage from "./flags.storage";

export interface IStorage {
  getUserById(userId: string): Promise<User | undefined>;
  getContractorIdByUserId(userId: string): Promise<string | undefined>;
  getAllReports(): Promise<Report[]>;
  getReportsByUser(userId: string): Promise<Report[]>;
  getAvailableContracts(): Promise<Report[]>;
  getReport(id: string | number): Promise<Report | undefined>;
  getLatestReport(): Promise<Report | undefined>;
  createReport(report: Pick<InsertReport, "area" | "complaintType" | "description" | "estimatedImpact"> & { userId: string; descriptionOriginal?: string; descriptionTranslated?: string | null; languageCode?: string | null; images?: { data: string; mimeType: "image/jpeg" | "image/png" | "image/webp" }[] }): Promise<Report>;
  updateReportStatus(id: string | number, status: string): Promise<Report>;
  assignContractor(id: string | number, data: AssignContractorRequest): Promise<Report>;
  allocateBudget(reportId: string | number, data: AllocateBudgetData): Promise<Report>;
  submitFeedback(id: string | number, data: SubmitFeedbackRequest, citizenUserId: string): Promise<Report>;
  updateReportTranslation(id: string | number, data: UpdateTranslationData): Promise<Report>;
  updateProgress(reportId: string | number, contractorId: string, progressNote: string, status?: string): Promise<Report>;
  submitBid(data: SubmitBidData): Promise<Bid>;
  getBidsForReport(reportId: string | number): Promise<BidWithContractor[]>;
  getMyBids(contractorId: string): Promise<(Bid & { report: Report })[]>;
  getExistingBid(reportId: string | number, contractorId: string): Promise<Bid | undefined>;
  acceptBid(bidId: string | number): Promise<Report>;
  getTransparencyProjects(): Promise<TransparencyProjectRow[]>;
  getTransparencyContractorStats(): Promise<ContractorStats[]>;
  getTransparencyAdminStats(): Promise<AdminStats[]>;
  seedTransparencyProjects(projects: InsertTransparencyProject[]): Promise<void>;
  flagReport(reportId: string | number, userId: string, category: string, reason: string): Promise<{ flag: ReportFlag; inflationPct: number | null; blocked: boolean; blockReason?: string }>;
  hasUserFlaggedReport(reportId: string | number, userId: string): Promise<boolean>;
  getFlagCountsAll(): Promise<Record<string, number>>;
  getAllFlagsWithReports(): Promise<{ flag: ReportFlag; report: Report }[]>;
  approveFlag(flagId: string | number): Promise<void>;
  dismissFlag(flagId: string | number): Promise<void>;
  getCorruptionStats(): Promise<CorruptionStats>;
}

class DatabaseStorage implements IStorage {
  async getUserById(userId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    return user;
  }

  async getContractorIdByUserId(userId: string): Promise<string | undefined> {
    const [contractor] = await db.select().from(contractors).where(eq(contractors.userId, userId)).limit(1);
    return contractor?.id;
  }

  getAllReports = reportsStorage.getAllReports;
  getReportsByUser = reportsStorage.getReportsByUser;
  getAvailableContracts = reportsStorage.getAvailableContracts;
  getReport = reportsStorage.getReport;
  getLatestReport = reportsStorage.getLatestReport;
  createReport = reportsStorage.createReport;
  updateReportStatus = reportsStorage.updateReportStatus;
  assignContractor = reportsStorage.assignContractor;
  allocateBudget = reportsStorage.allocateBudget;
  submitFeedback = reportsStorage.submitFeedback;
  updateReportTranslation = reportsStorage.updateReportTranslation;
  updateProgress = reportsStorage.updateProgress;
  submitBid = bidsStorage.submitBid;
  getBidsForReport = bidsStorage.getBidsForReport;
  getMyBids = bidsStorage.getMyBids;
  getExistingBid = bidsStorage.getExistingBid;
  acceptBid = bidsStorage.acceptBid;
  getTransparencyProjects = transparencyStorage.getTransparencyProjects;
  getTransparencyContractorStats = transparencyStorage.getTransparencyContractorStats;
  getTransparencyAdminStats = transparencyStorage.getTransparencyAdminStats;
  seedTransparencyProjects = transparencyStorage.seedTransparencyProjects;
  flagReport = flagsStorage.flagReport;
  hasUserFlaggedReport = flagsStorage.hasUserFlaggedReport;
  getFlagCountsAll = flagsStorage.getFlagCountsAll;
  getAllFlagsWithReports = flagsStorage.getAllFlagsWithReports;
  approveFlag = flagsStorage.approveFlag;
  dismissFlag = flagsStorage.dismissFlag;
  getCorruptionStats = flagsStorage.getCorruptionStats;
}

export const storage = new DatabaseStorage();
