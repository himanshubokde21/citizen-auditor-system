import type { Report, Bid, BidWithContractor, InsertReport, AssignContractorRequest, SubmitFeedbackRequest, TransparencyProjectRow, ContractorStats, AdminStats, InsertTransparencyProject, ReportFlag, User } from "@shared/schema";

export type { Report, Bid, BidWithContractor, InsertReport, AssignContractorRequest, SubmitFeedbackRequest, TransparencyProjectRow, ContractorStats, AdminStats, InsertTransparencyProject, ReportFlag };

export type UserProfile = User;

export type CorruptionStats = {
  flaggedReports: { report: Report; flagCount: number; topCategory: string }[];
  singleBidContracts: { report: Report; bidCount: number }[];
  directAssignments: { report: Report }[];
  contractorConcentration: { contractorId: string; contractorName: string; count: number }[];
  trustScore: number;
};

export type AllocateBudgetData = {
  finalBudget: number;
  estimatedCost?: number;
  materialCost?: number;
  laborCost?: number;
  inflationPercentage?: number;
  inflationStatus?: string;
  duration: string;
  requiredSkills?: string;
};

export type SubmitBidData = {
  reportId: string;
  contractorId: string;
  bidAmount: number;
  completionTime: string;
  statement: string;
};

export type UpdateTranslationData = {
  descriptionOriginal?: string;
  descriptionTranslated: string;
  languageCode: string;
};
