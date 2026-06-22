import type { UserProfile } from "@shared/models/user-profiles";
import type { Report, InsertReport, AssignContractorRequest, SubmitFeedbackRequest } from "@shared/models/reports";
import type { Bid, BidWithContractor } from "@shared/models/bids";
import type { InsertTransparencyProject, TransparencyProjectRow, ContractorStats, AdminStats } from "@shared/models/transparency-projects";
import type { ReportFlag } from "@shared/models/report-flags";
import type { AllocateBudgetData, SubmitBidData, UpdateTranslationData, CorruptionStats } from "../../types/storage.types";

import * as userProfilesStorage from "./user-profiles.storage";
import * as reportsStorage from "./reports.storage";
import * as bidsStorage from "./bids.storage";
import * as transparencyStorage from "./transparency.storage";
import * as flagsStorage from "./flags.storage";

export interface IStorage {
  getUserProfile(userId: string): Promise<UserProfile | undefined>;
  setUserProfileRole(userId: string, role: string): Promise<UserProfile>;
  clearUserProfileRole(userId: string): Promise<void>;

  getAllReports(): Promise<Report[]>;
  getReportsByUser(userId: string): Promise<Report[]>;
  getAvailableContracts(): Promise<Report[]>;
  getReport(id: number): Promise<Report | undefined>;
  getLatestReport(): Promise<Report | undefined>;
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
  allocateBudget(reportId: number, data: AllocateBudgetData): Promise<Report>;
  submitFeedback(id: number, data: SubmitFeedbackRequest): Promise<Report>;
  updateReportTranslation(id: number, data: UpdateTranslationData): Promise<Report>;
  updateProgress(reportId: number, contractorId: string, progressNote: string): Promise<Report>;

  submitBid(data: SubmitBidData): Promise<Bid>;
  getBidsForReport(reportId: number): Promise<BidWithContractor[]>;
  getMyBids(contractorId: string): Promise<(Bid & { report: Report })[]>;
  getExistingBid(reportId: number, contractorId: string): Promise<Bid | undefined>;
  acceptBid(bidId: number): Promise<Report>;

  getTransparencyProjects(): Promise<TransparencyProjectRow[]>;
  getTransparencyContractorStats(): Promise<ContractorStats[]>;
  getTransparencyAdminStats(): Promise<AdminStats[]>;
  seedTransparencyProjects(projects: InsertTransparencyProject[]): Promise<void>;

  flagReport(reportId: number, userId: string, category: string, reason: string): Promise<{ flag: ReportFlag; inflationPct: number | null; blocked: boolean; blockReason?: string }>;
  hasUserFlaggedReport(reportId: number, userId: string): Promise<boolean>;
  getFlagCountsAll(): Promise<Record<number, number>>;
  getAllFlagsWithReports(): Promise<{ flag: ReportFlag; report: Report }[]>;
  approveFlag(flagId: number): Promise<void>;
  dismissFlag(flagId: number): Promise<void>;
  getCorruptionStats(): Promise<CorruptionStats>;
}

class DatabaseStorage implements IStorage {
  getUserProfile = userProfilesStorage.getUserProfile;
  setUserProfileRole = userProfilesStorage.setUserProfileRole;
  clearUserProfileRole = userProfilesStorage.clearUserProfileRole;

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
