// Re-export report-related schema from the shared module
export {
  reports,
  insertReportSchema,
  reportFlags,
  FLAG_CATEGORIES,
  FLAG_CATEGORY_LABELS,
  FLAG_STATUSES,
} from "@shared/schema";

export type {
  Report,
  InsertReport,
  ReportFlag,
  FlagCategory,
  FlagStatus,
  FlagWithReport,
  UpdateReportStatusRequest,
  AssignContractorRequest,
  SubmitFeedbackRequest,
} from "@shared/schema";
