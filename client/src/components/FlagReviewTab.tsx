import { useAdminFlags, useApproveFlag, useDismissFlag } from "@/hooks/use-reports";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Flag, CheckCircle2, XCircle, AlertTriangle, TrendingUp,
  Clock, Loader2, ShieldAlert,
} from "lucide-react";
import { format } from "date-fns";
import { FLAG_CATEGORY_LABELS } from "@shared/schema";

const FLAG_STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 border-amber-200 dark:border-amber-500/30",
  approved: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300 border-red-200 dark:border-red-500/30",
  dismissed: "bg-muted text-muted-foreground border-border",
};

const FLAG_STATUS_ICONS: Record<string, React.ReactNode> = {
  pending: <Clock className="w-3 h-3" />,
  approved: <CheckCircle2 className="w-3 h-3" />,
  dismissed: <XCircle className="w-3 h-3" />,
};

const FLAG_STATUS_LABELS: Record<string, string> = {
  pending: "Pending Review",
  approved: "Approved",
  dismissed: "Dismissed",
};

function InflationBadge({ pct }: { pct: number | null }) {
  if (pct == null) return <span className="text-xs text-muted-foreground">N/A</span>;
  const cls =
    pct > 30 ? "text-red-700 bg-red-50 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/30"
    : pct > 10 ? "text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30"
    : "text-green-700 bg-green-50 border-green-200 dark:bg-green-500/10 dark:text-green-300 dark:border-green-500/30";
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border ${cls}`}>
      <TrendingUp className="w-3 h-3" />
      {pct >= 0 ? "+" : ""}{pct.toFixed(1)}% inflation
    </span>
  );
}

export function FlagReviewTab() {
  const { data: flagRows, isLoading } = useAdminFlags();
  const { mutate: approveFlag, isPending: isApproving } = useApproveFlag();
  const { mutate: dismissFlag, isPending: isDismissing } = useDismissFlag();

  const pending = (flagRows ?? []).filter(r => r.flag.status === "pending");
  const resolved = (flagRows ?? []).filter(r => r.flag.status !== "pending");

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
      </div>
    );
  }

  if (!flagRows || flagRows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
        <ShieldAlert className="w-10 h-10 opacity-30" />
        <p className="font-medium">No flags submitted yet</p>
        <p className="text-sm text-center max-w-xs">
          When citizens flag reports with &gt;10% budget inflation, they appear here for your review.
        </p>
      </div>
    );
  }

  const FlagCard = ({ flag, report }: { flag: any; report: any }) => {
    const isPending = flag.status === "pending";
    return (
      <Card
        className={`border transition-all ${
          isPending
            ? "border-orange-200 dark:border-orange-500/30 bg-orange-50/30 dark:bg-orange-500/5"
            : "opacity-70"
        }`}
        data-testid={`flag-card-${flag.id}`}
      >
        <CardContent className="p-4 space-y-3">
          {/* Header row */}
          <div className="flex flex-wrap items-start gap-2 justify-between">
            <div className="flex items-center gap-2 flex-wrap">
              <Flag className="w-4 h-4 text-orange-500 shrink-0" />
              <span className="font-semibold text-sm text-foreground">
                #{report.id} · {report.complaintType}
              </span>
              <span className="text-xs text-muted-foreground">{report.area}</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className={`text-[10px] font-semibold gap-1 border ${FLAG_STATUS_STYLES[flag.status]}`}>
                {FLAG_STATUS_ICONS[flag.status]}
                {FLAG_STATUS_LABELS[flag.status]}
              </Badge>
              <InflationBadge pct={flag.inflationPct} />
            </div>
          </div>

          {/* Flag details */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="bg-card rounded-lg border p-2.5 space-y-1">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                Category
              </p>
              <p className="text-sm font-medium text-foreground">
                {FLAG_CATEGORY_LABELS[flag.category as keyof typeof FLAG_CATEGORY_LABELS] ?? flag.category}
              </p>
            </div>
            <div className="bg-card rounded-lg border p-2.5 space-y-1">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                Report Status
              </p>
              <p className="text-sm font-medium text-foreground">{report.status}</p>
            </div>
          </div>

          {/* Reason */}
          <div className="bg-card rounded-lg border p-2.5 space-y-1">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Citizen's Justification
            </p>
            <p className="text-sm text-foreground/80 italic">"{flag.reason}"</p>
          </div>

          {/* Analytics hint if high inflation */}
          {flag.inflationPct != null && flag.inflationPct > 30 && (
            <div className="flex items-start gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg p-2.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>Budget inflation of {flag.inflationPct.toFixed(1)}% detected — significantly above the 30% high-risk threshold. Cross-check in Transparency Analytics.</span>
            </div>
          )}

          {/* Timestamp + actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-muted-foreground">
              Flagged {format(new Date(flag.timestamp), "MMM d, yyyy · HH:mm")}
            </p>
            {isPending && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs gap-1.5 border-muted-foreground/30 text-muted-foreground hover:border-muted-foreground/60"
                  disabled={isDismissing || isApproving}
                  onClick={() => dismissFlag(flag.id)}
                  data-testid={`button-dismiss-flag-${flag.id}`}
                >
                  {isDismissing ? <Loader2 className="w-3 h-3 animate-spin" /> : <XCircle className="w-3 h-3" />}
                  Dismiss
                </Button>
                <Button
                  size="sm"
                  className="text-xs gap-1.5 bg-red-600 hover:bg-red-700 text-white"
                  disabled={isApproving || isDismissing}
                  onClick={() => approveFlag(flag.id)}
                  data-testid={`button-approve-flag-${flag.id}`}
                >
                  {isApproving ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                  Approve & Cancel Report
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Summary row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Pending Review", val: pending.length, color: "text-amber-600 dark:text-amber-400" },
          { label: "Approved / Cancelled", val: resolved.filter(r => r.flag.status === "approved").length, color: "text-red-600 dark:text-red-400" },
          { label: "Dismissed", val: resolved.filter(r => r.flag.status === "dismissed").length, color: "text-muted-foreground" },
        ].map(({ label, val, color }) => (
          <Card key={label} className="text-center">
            <CardContent className="py-3 px-2">
              <p className={`text-2xl font-bold ${color}`}>{val}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Pending flags */}
      {pending.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            Pending Review ({pending.length})
          </h3>
          {pending.map(({ flag, report }) => (
            <FlagCard key={flag.id} flag={flag} report={report} />
          ))}
        </div>
      )}

      {/* Resolved flags */}
      {resolved.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Resolved ({resolved.length})
          </h3>
          {resolved.map(({ flag, report }) => (
            <FlagCard key={flag.id} flag={flag} report={report} />
          ))}
        </div>
      )}
    </div>
  );
}
