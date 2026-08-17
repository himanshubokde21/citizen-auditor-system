import { pgEnum } from "drizzle-orm/pg-core"

export const ComplaintTypeEnum = pgEnum("complaint_type", [
    "Broken Road",
    "Water Leakage",
    "Sewage",
    "Drainage",
    "Street Light",
    "electricity",
    "graffiti",
    "broken bench",
    "garbage",
    "pothole",
    "pipeline",
])


export const ReportStatusEnum = pgEnum("report_status", [
    "report Send",
    "report Received",
    "report varified",
    "Budget Allocated",
    "Contractor Selected",
    "work started",
    "work done",
    "feedback",
    "done"
])


export const FlagCategoriesEnum = pgEnum("flag_categories", [
    "budget_inflation",
    "contractor_collusion",
    "bribe_suspected",
    "work_not_done",
    "poor_quality",
    "other",
])

export const FlagStatusEnum = pgEnum("flag_status", [
    "pending", 
    "approved", 
    "dismissed"
]);


export const COMPLAINT_TYPES = ComplaintTypeEnum.enumValues;
export type ComplaintType = (typeof COMPLAINT_TYPES)[number];

export const FLAG_CATEGORIES = FlagCategoriesEnum.enumValues;
export type FlagCategory = (typeof FLAG_CATEGORIES)[number];
export const FLAG_CATEGORY_LABELS: Record<FlagCategory, string> = {
  budget_inflation: "Budget Inflation",
  contractor_collusion: "Contractor Collusion",
  bribe_suspected: "Bribe Suspected",
  work_not_done: "Work Not Done",
  poor_quality: "Poor Quality",
  other: "Other",
};
