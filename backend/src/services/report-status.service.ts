import type { Report } from "@shared/models/reports";

const dbToDisplayStatus = new Map<string, string>([
  ["report Send", "Report Sent"],
  ["report Received", "Received"],
  ["report varified", "Admin Verified"],
  ["Budget Allocated", "Budget Allocated"],
  ["Contractor Selected", "Contractor Selected"],
  ["work started", "Work Started"],
  ["work done", "Work Completed"],
  ["feedback", "Feedback Submitted"],
  ["done", "Work Completed"],
]);

const displayToDbStatus = new Map<string, string>([
  ["Report Sent", "report Send"],
  ["Received", "report Received"],
  ["Admin Verified", "report varified"],
  ["Budget Allocated", "Budget Allocated"],
  ["Contractor Selected", "Contractor Selected"],
  ["Work Started", "work started"],
  ["Work Completed", "work done"],
  ["Feedback Submitted", "feedback"],
]);

export function toDbReportStatus(status: string): Report["status"] {
  return (displayToDbStatus.get(status) ?? status) as Report["status"];
}

export function toDisplayReport(report: any): Report {
  if (!report) return report;
  const displayStatus = report.status ? dbToDisplayStatus.get(report.status) ?? report.status : "Report Sent";
  return {
    ...report,
    status: displayStatus as any,
    timestamp: report.createdAt ?? null,
  };
}

export function toDisplayReports(reports: any[]): Report[] {
  if (!Array.isArray(reports)) return [];
  return reports.map(toDisplayReport);
}
