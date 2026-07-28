import { pgEnum } from "drizzle-orm/pg-core"

export const complaintType = pgEnum("complaint_type", [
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


export const reportStatus = pgEnum("report_status", [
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


export const FlagCategories = pgEnum("flag_categories", [
    "budget_inflation",
    "contractor_collusion",
    "bribe_suspected",
    "work_not_done",
    "poor_quality",
    "other",
])

export const FlagStatus = pgEnum("flag_status", [
    "pending", 
    "approved", 
    "dismissed"
]);

