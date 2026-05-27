import type { Report, UserProfile, Bid, BidWithContractor, InsertReport, AssignContractorRequest, SubmitFeedbackRequest, TransparencyProjectRow, ContractorStats, AdminStats, InsertTransparencyProject, ReportFlag } from "@shared/schema";

export type { Report, UserProfile, Bid, BidWithContractor, InsertReport, AssignContractorRequest, SubmitFeedbackRequest, TransparencyProjectRow, ContractorStats, AdminStats, InsertTransparencyProject, ReportFlag };

export type CorruptionStats = {
  flaggedReports: { report: Report; flagCount: number; topCategory: string }[];
  singleBidContracts: { report: Report; bidCount: number }[];
  directAssignments: { report: Report }[];
  contractorConcentration: { contractorId: string; contractorName: string; count: number }[];
  trustScore: number;
};

export type AllocateBudgetData = {
  finalBudget: number;
  estimatedCost: number;
  materialCost: number;
  laborCost: number;
  inflationPercentage: number;
  inflationStatus: string;
  duration: string;
  requiredSkills: string;
};

export type SubmitBidData = {
  reportId: number;
  contractorId: string;
  bidAmount: number;
  completionTime: string;
  notes?: string;
};

export type UpdateTranslationData = {
  descriptionOriginal: string;
  descriptionTranslated: string;
  languageCode: string;
};
