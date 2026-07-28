export const INFLATION_THRESHOLD_PCT = 10;
export const INFLATION_STATUS_FLAGGED = "Under Investigation";
export const INFLATION_STATUS_NORMAL = "Normal";

export const DEPARTMENT_MAP: Record<string, string> = {
  "broken road": "Public Works",
  "pothole": "Public Works",
  "water leakage": "Water Supply",
  "pipeline": "Water Supply",
  "garbage": "Sanitation",
  "sewage": "Sanitation",
  "drainage": "Sanitation",
  "street light": "Electrical",
  "electricity": "Electrical",
  "graffiti": "Heritage Conservation",
  "broken bench": "Parks & Recreation",
};

export const REAL_PROJECT_STATUSES = [
  "Budget Allocated",
  "Contractor Selected",
  "Work Started",
  "Work Completed",
  "Feedback Submitted",
  "Under Investigation",
  "Cancelled",
] as const;
