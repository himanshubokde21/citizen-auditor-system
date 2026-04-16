import { useReports, useBlockchainVerification, useMyBids, useFlagCounts } from "@/hooks/use-reports";
import { BlockchainVisualizer } from "@/components/BlockchainVisualizer";
import { Loader2, ShieldCheck, AlertTriangle, Gavel, IndianRupee, Clock, ClipboardList, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { useLanguage } from "@/contexts/LanguageContext";
import { useQuery } from "@tanstack/react-query";
import { Report } from "@shared/schema";

const statusColors: Record<string, string> = {
  "Report Sent": "bg-pink-100 text-pink-800 dark:bg-pink-500/15 dark:text-pink-300",
  "Received": "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  "Admin Verified": "bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300",
  "Budget Allocated": "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  "Contractor Selected": "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  "Work Started": "bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300",
  "Work Completed": "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-500/15 dark:text-fuchsia-300",
  "Feedback Submitted": "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  "Under Investigation": "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
  "Cancelled": "bg-red-100 text-red-900 dark:bg-red-500/20 dark:text-red-300",
};

const bidStatusStyles: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  accepted: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  rejected: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
};

function useBidsForReport(reportId: number) {
  return useQuery({
    queryKey: ["/api/reports/:id/bids", reportId],
    queryFn: async () => {
      const res = await fetch(`/api/reports/${reportId}/bids`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });
}

function useAllBids() {
  return useQuery({
    queryKey: ["/api/all-bids"],
    queryFn: async () => {
      const res = await fetch("/api/bids/mine", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });
}

type LedgerEvent = {
  id: string;
  type: "report_status" | "budget_allocated" | "bid_submitted" | "contractor_assigned" | "progress_update" | "feedback";
  timestamp: Date;
  reportId: number;
  reportType: string;
  area: string;
  description: string;
  actor?: string;
  amount?: number;
};

function computePublicTrustScore(reports: any[], flagCounts: Record<string, number>) {
  if (!reports.length) return 100;
  const completed = reports.filter((r: any) => r.status === "Work Completed" || r.status === "Feedback Submitted").length;
  const resolutionRate = (completed / reports.length) * 40;
  const totalFlagged = Object.keys(flagCounts).length;
  const lowFlagRate = (1 - Math.min(totalFlagged / reports.length, 1)) * 30;
  const avgRating = reports.filter((r: any) => r.citizenRating).length > 0
    ? reports.filter((r: any) => r.citizenRating).reduce((s: number, r: any) => s + r.citizenRating, 0)
      / reports.filter((r: any) => r.citizenRating).length
    : 3;
  const satisfactionScore = (avgRating / 5) * 30;
  return Math.round(resolutionRate + lowFlagRate + satisfactionScore);
}

export default function PublicLedger() {
  const { t } = useLanguage();
  const { data: reports, isLoading } = useReports();
  const { data: verification, refetch, isFetching: isVerifying } = useBlockchainVerification();
  const { data: flagCounts } = useFlagCounts();

  // Build a complete timeline of all events from reports
  const ledgerEvents = buildLedgerEvents(reports || []);

  const trustScore = reports && flagCounts
    ? computePublicTrustScore(reports, flagCounts as Record<string, number>)
    : null;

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

      {verification && (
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
                {t("invalidBlocksAt")} {verification.invalidBlocks.join(", ")}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Blockchain visualizer */}
      <div className="bg-card/50 p-6 rounded-xl border">
        <BlockchainVisualizer reports={reports || []} />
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
              {reports?.map((report) => (
                <tr key={report.id} className="hover:bg-primary/5 transition-colors group">
                  <td className="p-4 font-mono text-primary font-bold">#{report.id}</td>
                  <td className="p-4 text-muted-foreground whitespace-nowrap">
                    {format(new Date(report.timestamp), 'MMM d, HH:mm')}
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
            </tbody>
          </table>
        </div>
      </div>

      {/* Bids Ledger */}
      <div>
        <h2 className="text-xl font-serif font-bold mb-4 flex items-center gap-2">
          <Gavel className="w-5 h-5 text-primary" />
          Contractor Bids Ledger
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          All bids submitted by contractors are recorded here for public transparency.
        </p>

        {/* Render bids per report that has them */}
        <ReportBidsTables reports={(reports || []).filter(r => r.budget && r.status !== "Admin Verified" && r.status !== "Report Sent" && r.status !== "Received")} />
      </div>

      {/* Activity timeline */}
      <div>
        <h2 className="text-xl font-serif font-bold mb-4">Blockchain Activity Timeline</h2>
        <div className="space-y-2">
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

function ReportBidsTables({ reports }: { reports: Report[] }) {
  if (reports.length === 0) {
    return (
      <div className="text-center py-10 bg-muted rounded-xl border-2 border-dashed">
        <Gavel className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
        <p className="text-muted-foreground text-sm">No contracts published to marketplace yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {reports.map(report => (
        <ReportBidsTable key={report.id} report={report} />
      ))}
    </div>
  );
}

const statusBadgeStyles: Record<string, string> = {
  "Budget Allocated": "bg-red-100 text-red-800 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30",
  "Contractor Selected": "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
  "Work Started": "bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30",
  "Work Completed": "bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:border-fuchsia-500/30",
  "Feedback Submitted": "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30",
};

const contractorAssignedStatuses = ["Contractor Selected", "Work Started", "Work Completed", "Feedback Submitted"];

function ReportBidsTable({ report }: { report: Report }) {
  const { data: bids, isLoading } = useBidsForReport(report.id);

  if (isLoading) return (
    <div className="h-16 flex items-center justify-center bg-muted rounded-lg border">
      <Loader2 className="w-4 h-4 animate-spin text-primary" />
    </div>
  );

  const bidList = bids as any[] | undefined;
  const isContractorAssigned = contractorAssignedStatuses.includes(report.status);
  const acceptedBid = bidList?.find((b: any) => b.status === "accepted");

  return (
    <div className="bg-card border rounded-xl overflow-hidden shadow-sm">
      {/* Report header */}
      <div className="p-4 bg-muted border-b flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-primary font-bold text-sm">#{report.id}</span>
          <span className="text-border">·</span>
          <span className="font-semibold text-sm">{report.complaintType}</span>
          <span className="text-border">·</span>
          <span className="text-muted-foreground text-sm">{report.area}</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={`${statusBadgeStyles[report.status] || "bg-gray-100"} border text-[11px] font-bold`}>
            {report.status}
          </Badge>
          <span className="font-mono text-primary font-bold text-sm">₹{report.budget?.toLocaleString("en-IN")}</span>
        </div>
      </div>

      {/* Assigned contractor banner */}
      {isContractorAssigned && acceptedBid && (
        <div className="px-4 py-3 bg-green-50 dark:bg-green-500/10 border-b border-green-100 dark:border-green-500/20 flex items-center gap-3 flex-wrap">
          <div className="w-7 h-7 rounded-full bg-green-100 dark:bg-green-500/20 flex items-center justify-center shrink-0">
            <User className="w-3.5 h-3.5 text-green-700 dark:text-green-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-green-800 dark:text-green-300">Assigned Contractor: {acceptedBid.contractorName}</p>
            {acceptedBid.contractorEmail && <p className="text-[10px] text-green-600 dark:text-green-400">{acceptedBid.contractorEmail}</p>}
          </div>
          <div className="flex items-center gap-3 text-[11px] font-semibold text-green-700 dark:text-green-400">
            <span className="flex items-center gap-1"><IndianRupee className="w-3 h-3" />₹{acceptedBid.bidAmount.toLocaleString("en-IN")}</span>
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{acceptedBid.completionTime}</span>
          </div>
          {report.progressNote && (
            <div className="w-full mt-1 flex items-start gap-1.5 text-[11px] text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-500/10 rounded px-2 py-1.5 border border-teal-100 dark:border-teal-500/20">
              <ClipboardList className="w-3 h-3 mt-0.5 shrink-0" />
              <span className="font-medium">Progress: {report.progressNote}</span>
            </div>
          )}
        </div>
      )}

      {/* Bids table */}
      {!bidList || bidList.length === 0 ? (
        <div className="p-6 text-center text-sm text-muted-foreground">
          {isContractorAssigned
            ? <span className="text-xs text-amber-700">Contractor was assigned directly — no competitive bids on record.</span>
            : "No bids submitted yet"}
        </div>
      ) : (
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="p-3 text-left font-semibold text-muted-foreground text-[10px] uppercase tracking-wider">Contractor</th>
              <th className="p-3 text-left font-semibold text-muted-foreground text-[10px] uppercase tracking-wider">Bid Amount</th>
              <th className="p-3 text-left font-semibold text-muted-foreground text-[10px] uppercase tracking-wider">Timeline</th>
              <th className="p-3 text-left font-semibold text-muted-foreground text-[10px] uppercase tracking-wider">Notes</th>
              <th className="p-3 text-left font-semibold text-muted-foreground text-[10px] uppercase tracking-wider">Status</th>
              <th className="p-3 text-left font-semibold text-muted-foreground text-[10px] uppercase tracking-wider">Submitted</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {bidList.map((bid: any) => (
              <tr key={bid.id} className={`hover:bg-muted transition-colors ${bid.status === "accepted" ? "bg-green-50/40" : bid.status === "rejected" ? "opacity-50" : ""}`}>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="w-3 h-3 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-xs">{bid.contractorName}</p>
                      {bid.contractorEmail && <p className="text-[10px] text-muted-foreground">{bid.contractorEmail}</p>}
                    </div>
                  </div>
                </td>
                <td className="p-3">
                  <span className="font-mono font-bold text-primary">₹{bid.bidAmount.toLocaleString("en-IN")}</span>
                  {report.budget && bid.bidAmount <= report.budget && (
                    <span className="text-[10px] text-green-600 block font-semibold">
                      {Math.round(((report.budget - bid.bidAmount) / report.budget) * 100)}% under budget
                    </span>
                  )}
                </td>
                <td className="p-3 font-mono text-sm">{bid.completionTime}</td>
                <td className="p-3 max-w-[160px]">
                  {bid.notes ? (
                    <span className="text-xs text-foreground/70 italic truncate block" title={bid.notes}>"{bid.notes}"</span>
                  ) : (
                    <span className="text-muted-foreground/40 text-xs">—</span>
                  )}
                </td>
                <td className="p-3">
                  <Badge className={`${bidStatusStyles[bid.status]} border-none text-[10px] font-bold capitalize`}>
                    {bid.status}
                  </Badge>
                </td>
                <td className="p-3 text-muted-foreground text-xs whitespace-nowrap">
                  {format(new Date(bid.timestamp), "MMM d, HH:mm")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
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
      timestamp: new Date(report.timestamp),
      reportId: report.id,
      reportType: report.complaintType,
      area: report.area,
      description: `New civic issue reported: ${report.complaintType}`,
    });

    // Budget allocated
    if (report.budget && (report.status === "Budget Allocated" || report.status === "Contractor Selected" || report.status === "Work Started" || report.status === "Work Completed" || report.status === "Feedback Submitted")) {
      events.push({
        id: `report-${report.id}-budget`,
        type: "budget_allocated",
        timestamp: new Date(new Date(report.timestamp).getTime() + 1000 * 60),
        reportId: report.id,
        reportType: report.complaintType,
        area: report.area,
        description: `Admin allocated budget and published to marketplace`,
        amount: report.budget,
      });
    }

    // Contractor selected
    if (report.contractorId && (report.status === "Contractor Selected" || report.status === "Work Started" || report.status === "Work Completed" || report.status === "Feedback Submitted")) {
      events.push({
        id: `report-${report.id}-assigned`,
        type: "contractor_assigned",
        timestamp: new Date(new Date(report.timestamp).getTime() + 1000 * 60 * 2),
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
        timestamp: new Date(new Date(report.timestamp).getTime() + 1000 * 60 * 3),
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
        timestamp: new Date(new Date(report.timestamp).getTime() + 1000 * 60 * 4),
        reportId: report.id,
        reportType: report.complaintType,
        area: report.area,
        description: `Citizen rated work: ${report.citizenRating}/5 stars`,
      });
    }
  }

  return events.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
}
