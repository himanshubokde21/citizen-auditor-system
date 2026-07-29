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

