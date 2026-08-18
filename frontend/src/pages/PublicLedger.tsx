import { useBlockchainVerification, usePublicLedger } from "@/hooks/use-reports";
import { BlockchainVisualizer } from "@/components/BlockchainVisualizer";
import { Loader2, ShieldCheck, AlertTriangle, Gavel, IndianRupee, ClipboardList, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { useLanguage } from "@/contexts/LanguageContext";
import { Report } from "@shared/schema";

const statusColors: Record<string, string> = {
  "Report Sent": "bg-pink-100 text-pink-800 dark:bg-pink-500/15 dark:text-pink-300",
  "Received": "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  "Admin Verified": "bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300",
  "Budget Allocated": "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  "Contractor Selected": "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  "work started": "bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300",
  "work done": "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-500/15 dark:text-fuchsia-300",
  "feedback": "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  "done": "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  "Under Investigation": "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
  "Cancelled": "bg-red-100 text-red-900 dark:bg-red-500/20 dark:text-red-300",
};


type LedgerEvent = {
  id: string;
  type: "report_status" | "budget_allocated" | "bid_submitted" | "contractor_assigned" | "progress_update" | "feedback";
  timestamp: Date;
  reportId: string;
  reportType: string;
  area: string;
  description: string;
  actor?: string;
  amount?: number;
};

function computePublicTrustScore(reports: Report[], flagCounts: Record<string, number>) {
  if (reports.length === 0) return 100;
  const completed = reports.filter((r) => r.status === "work done" || r.status === "feedback" || r.status === "done").length;
  const resolutionRate = (completed / reports.length) * 40;
  const totalFlagged = Object.keys(flagCounts).length;
  const lowFlagRate = (1 - Math.min(totalFlagged / reports.length, 1)) * 30;
  const ratedReports = reports.filter((r) => typeof r.citizenRating === "number");
  const avgRating = ratedReports.length > 0
    ? ratedReports.reduce((sum, report) => sum + (report.citizenRating ?? 0), 0) / ratedReports.length
    : 3;
  const satisfactionScore = (avgRating / 5) * 30;
  return Math.max(0, Math.min(100, Math.round(resolutionRate + lowFlagRate + satisfactionScore)));
}

function toDate(value: Report["timestamp"] | Report["createdAt"]): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value: Report["timestamp"] | Report["createdAt"], pattern: string) {
  const date = toDate(value);
  return date ? format(date, pattern) : "—";
}

export default function PublicLedger() {
  const { t } = useLanguage();
  const { data: ledger, isLoading, isError, error } = usePublicLedger();
  const { data: verification, error: verificationError, refetch, isFetching: isVerifying } = useBlockchainVerification();
  const reports = ledger?.reports ?? [];
  const flagCounts = ledger?.flagCounts ?? {};

  // Build a complete timeline of all events from reports
  const ledgerEvents = buildLedgerEvents(reports);

  const trustScore = computePublicTrustScore(reports, flagCounts);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">{t("publicTransparencyLedger")}</h1>
          <p className="text-muted-foreground mt-1">{t("immutableRecord")}</p>
        </div>
        <Button
          variant="outline"
          onClick={() => refetch()}
          disabled={isVerifying}
          className="gap-2"
        >
          {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4 text-green-600" />}
          {isVerifying ? t("verifying") : t("verifyIntegrity")}
        </Button>
      </div>

      {isError && (
        <div className="p-4 rounded-lg border bg-red-50 border-red-200 text-red-800">
          <p className="font-semibold">Public ledger data could not be loaded</p>
          <p className="text-sm mt-1">{error instanceof Error ? error.message : "Please try again later."}</p>
        </div>
      )}

      {/* ── Public Trust Score ─────────────────────────────────── */}
      {trustScore !== null && (
        <div className={`rounded-xl border-2 p-5 flex flex-col md:flex-row items-center gap-5 ${
          trustScore >= 70 ? "border-green-300 bg-green-50 dark:border-green-500/40 dark:bg-green-500/10" :
          trustScore >= 45 ? "border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10" :
          "border-red-300 bg-red-50 dark:border-red-500/40 dark:bg-red-500/10"
        }`}>
          <div className={`text-5xl font-black font-mono shrink-0 ${
            trustScore >= 70 ? "text-green-600" : trustScore >= 45 ? "text-amber-600" : "text-red-600"
          }`}>{trustScore}<span className="text-xl font-normal text-muted-foreground">/100</span></div>
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className={`w-5 h-5 ${trustScore >= 70 ? "text-green-600" : trustScore >= 45 ? "text-amber-600" : "text-red-600"}`} />
              <span className="font-serif font-bold text-lg">
                Public Trust Score —{" "}
                {trustScore >= 70 ? "High Trust" : trustScore >= 45 ? "Moderate Trust" : "Low Trust — Action Needed"}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              This live score is calculated from resolution rate, citizen satisfaction ratings, and whistleblow flag rate.
              It updates automatically as reports are resolved and citizens submit feedback.
            </p>
            <div className="w-full bg-background/70 rounded-full h-2.5 mt-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-1000 ${
                  trustScore >= 70 ? "bg-green-500" : trustScore >= 45 ? "bg-amber-500" : "bg-red-500"
                }`}
                style={{ width: `${trustScore}%` }}
              />
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className={`text-xs font-bold uppercase tracking-wider ${
              trustScore >= 70 ? "text-green-700" : trustScore >= 45 ? "text-amber-700" : "text-red-700"
            }`}>
              {Object.keys(flagCounts || {}).length} report{Object.keys(flagCounts || {}).length !== 1 ? "s" : ""} flagged
            </div>
          </div>
        </div>
      )}

      {verificationError && (
        <div className="p-4 rounded-lg border bg-amber-50 border-amber-200 text-amber-800">
          <p className="font-semibold">Ledger verification unavailable</p>
          <p className="text-sm mt-1">The ledger data below can still be viewed. This network/server error is not treated as tampering.</p>
        </div>
      )}

      {!verificationError && verification && (
        <div className={`p-4 rounded-lg border flex items-center gap-3 ${
          verification.isValid
            ? "bg-green-50 border-green-200 text-green-800"
            : "bg-red-50 border-red-200 text-red-800"
        }`}>
          {verification.isValid ? <ShieldCheck className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
          <div>
            <p className="font-semibold">
              {verification.isValid ? t("blockchainVerified") : t("tamperingDetected")}
            </p>
            {!verification.isValid && (
              <p className="text-sm mt-1">
                {t("invalidBlocksAt")} {verification.invalidBlocks.length > 0 ? verification.invalidBlocks.join(", ") : "unknown"}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Blockchain visualizer */}
      <div className="bg-card/50 p-6 rounded-xl border">
        <BlockchainVisualizer reports={reports} />
      </div>

      {/* Raw ledger table */}
      <div className="mt-8">
        <h2 className="text-xl font-serif font-bold mb-4">{t("rawLedgerData")}</h2>
        <div className="bg-card border rounded-lg overflow-hidden shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted border-b">
              <tr>
                <th className="p-4 font-medium text-muted-foreground uppercase tracking-wider text-[10px]">{t("blockId")}</th>
                <th className="p-4 font-medium text-muted-foreground uppercase tracking-wider text-[10px]">{t("timestampLabel")}</th>
                <th className="p-4 font-medium text-muted-foreground uppercase tracking-wider text-[10px]">{t("typeLabel")}</th>
                <th className="p-4 font-medium text-muted-foreground uppercase tracking-wider text-[10px]">{t("areaLabel")}</th>
                <th className="p-4 font-medium text-muted-foreground uppercase tracking-wider text-[10px]">Budget</th>
                <th className="p-4 font-medium text-muted-foreground uppercase tracking-wider text-[10px]">{t("status")}</th>
                <th className="p-4 font-medium text-muted-foreground uppercase tracking-wider text-[10px]">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {reports.map((report) => (
                <tr key={report.id} className="hover:bg-primary/5 transition-colors group">
                  <td className="p-4 font-mono text-primary font-bold">#{report.id}</td>
                  <td className="p-4 text-muted-foreground whitespace-nowrap">
                    {formatDate(report.timestamp ?? report.createdAt, 'MMM d, HH:mm')}
                  </td>
                  <td className="p-4">
                    <span className="font-bold text-foreground group-hover:text-primary transition-colors">{report.complaintType}</span>
                  </td>
                  <td className="p-4 text-foreground/70">{report.area}</td>
                  <td className="p-4">
                    {report.budget ? (
                      <span className="font-mono font-bold text-primary">₹{report.budget.toLocaleString("en-IN")}</span>
                    ) : (
                      <span className="text-muted-foreground/40 text-xs">—</span>
                    )}
                  </td>
                  <td className="p-4">
                    <Badge variant="outline" className={`${statusColors[report.status] || "bg-gray-100"} border-none shadow-sm`}>
                      {report.status}
                    </Badge>
                  </td>
                  <td className="p-4">
                    {report.progressNote ? (
                      <span className="text-xs text-teal-700 bg-teal-50 px-2 py-1 rounded border border-teal-100 max-w-[160px] truncate block" title={report.progressNote}>
                        {report.progressNote}
                      </span>
                    ) : (
                      <span className="text-muted-foreground/40 text-xs">—</span>
                    )}
                  </td>
                </tr>
              ))}
              {reports.length === 0 && (
                <tr>
                  <td className="p-6 text-center text-muted-foreground" colSpan={7}>No public ledger entries yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bids Ledger */}
      <div>
        <h2 className="text-xl font-serif font-bold mb-4 flex items-center gap-2">
          <Gavel className="w-5 h-5 text-primary" />
          Contractor Assignment Ledger
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          Public contract milestones are recorded here without calling protected contractor bid APIs.
        </p>

        <div className="text-sm text-muted-foreground bg-muted rounded-xl border p-4">
          Competitive bid details are intentionally not requested by the public ledger because the existing bid APIs are role-protected. Contractor assignment and budget milestones remain visible from public report records.
        </div>
      </div>

      {/* Activity timeline */}
      <div>
        <h2 className="text-xl font-serif font-bold mb-4">Blockchain Activity Timeline</h2>
        <div className="space-y-2">
          {ledgerEvents.length === 0 && (
            <div className="p-6 text-center text-sm text-muted-foreground bg-muted rounded-lg border border-dashed">No ledger activity has been recorded yet.</div>
          )}
          {ledgerEvents.map((event) => (
            <div key={event.id} className="flex items-start gap-4 p-4 bg-card border rounded-lg hover:bg-muted transition-colors">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                event.type === "bid_submitted" ? "bg-amber-100 text-amber-700" :
                event.type === "contractor_assigned" ? "bg-green-100 text-green-700" :
                event.type === "budget_allocated" ? "bg-primary/10 text-primary" :
                event.type === "progress_update" ? "bg-teal-100 text-teal-700" :
                event.type === "feedback" ? "bg-blue-100 text-blue-700" :
                "bg-muted text-muted-foreground"
              }`}>
                {event.type === "bid_submitted" && <Gavel className="w-4 h-4" />}
                {event.type === "contractor_assigned" && <ShieldCheck className="w-4 h-4" />}
                {event.type === "budget_allocated" && <IndianRupee className="w-4 h-4" />}
                {event.type === "progress_update" && <ClipboardList className="w-4 h-4" />}
                {event.type === "feedback" && <User className="w-4 h-4" />}
                {event.type === "report_status" && <ShieldCheck className="w-4 h-4" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-sm font-semibold">{event.description}</p>
                  <span className="text-[10px] font-mono text-muted-foreground whitespace-nowrap">
                    {format(event.timestamp, "MMM d, HH:mm")}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  <span className="font-mono text-primary">#{event.reportId}</span>
                  {" · "}{event.reportType} · {event.area}
                  {event.amount && <span className="font-mono font-bold text-primary ml-2">₹{event.amount.toLocaleString("en-IN")}</span>}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function buildLedgerEvents(reports: Report[]): LedgerEvent[] {
  const events: LedgerEvent[] = [];

  for (const report of reports) {
    // Report submitted
    events.push({
      id: `report-${report.id}-submitted`,
      type: "report_status",
      timestamp: toDate(report.timestamp ?? report.createdAt) ?? new Date(0),
      reportId: report.id,
      reportType: report.complaintType,
      area: report.area,
      description: `New civic issue reported: ${report.complaintType}`,
    });

    // Budget allocated
    if (report.budget && (report.status === "Budget Allocated" || report.status === "Contractor Selected" || report.status === "work started" || report.status === "work done" || report.status === "feedback" || report.status === "done")) {
      events.push({
        id: `report-${report.id}-budget`,
        type: "budget_allocated",
        timestamp: new Date((toDate(report.timestamp ?? report.createdAt)?.getTime() ?? 0) + 1000 * 60),
        reportId: report.id,
        reportType: report.complaintType,
        area: report.area,
        description: `Admin allocated budget and published to marketplace`,
        amount: report.budget,
      });
    }

    // Contractor selected
    if (report.contractorId && (report.status === "Contractor Selected" || report.status === "work started" || report.status === "work done" || report.status === "feedback" || report.status === "done")) {
      events.push({
        id: `report-${report.id}-assigned`,
        type: "contractor_assigned",
        timestamp: new Date((toDate(report.timestamp ?? report.createdAt)?.getTime() ?? 0) + 1000 * 60 * 2),
        reportId: report.id,
        reportType: report.complaintType,
        area: report.area,
        description: `Contractor bid accepted — contractor assigned to project`,
        amount: report.budget ?? undefined,
      });
    }

    // Progress update
    if (report.progressNote) {
      events.push({
        id: `report-${report.id}-progress`,
        type: "progress_update",
        timestamp: new Date((toDate(report.timestamp ?? report.createdAt)?.getTime() ?? 0) + 1000 * 60 * 3),
        reportId: report.id,
        reportType: report.complaintType,
        area: report.area,
        description: `Progress update: ${report.progressNote}`,
      });
    }

    // Citizen feedback
    if (report.citizenRating) {
      events.push({
        id: `report-${report.id}-feedback`,
        type: "feedback",
        timestamp: new Date((toDate(report.timestamp ?? report.createdAt)?.getTime() ?? 0) + 1000 * 60 * 4),
        reportId: report.id,
        reportType: report.complaintType,
        area: report.area,
        description: `Citizen rated work: ${report.citizenRating}/5 stars`,
      });
    }
  }

  return events.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
}
