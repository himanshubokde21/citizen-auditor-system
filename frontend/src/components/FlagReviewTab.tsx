import { useAdminFlags, useApproveFlag, useDismissFlag } from "@/hooks/use-reports";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Flag, CheckCircle2, XCircle, AlertTriangle, TrendingUp,
  Clock, Loader2, ShieldAlert, IndianRupee, BarChart2,
  Activity, Scale,
} from "lucide-react";
import { format } from "date-fns";
import { FLAG_CATEGORY_LABELS } from "@shared/schema";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  Tooltip, CartesianGrid, Cell, ReferenceLine,
  PieChart, Pie, LabelList,
} from "recharts";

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

const PIE_COLORS = ["#F2A33A", "#6A6FC4", "#33377A", "#CC7724", "#AEB3E0", "#23265E", "#E3D4B8"];

// PostgreSQL decimal values are serialized as strings by Drizzle.
function getInflationPct(flag: { inflationPct?: number | string | null }): number | null {
  if (flag.inflationPct == null || flag.inflationPct === "") return null;
  const value = Number(flag.inflationPct);
  return Number.isFinite(value) ? value : null;
}

function InflationBadge({ pct }: { pct: number | null }) {
  if (pct == null) return <span className="text-xs text-muted-foreground">N/A</span>;
  const cls =
    pct > 30
      ? "text-red-700 bg-red-50 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/30"
      : pct > 10
      ? "text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30"
      : "text-green-700 bg-green-50 border-green-200 dark:bg-green-500/10 dark:text-green-300 dark:border-green-500/30";
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border ${cls}`}>
      <TrendingUp className="w-3 h-3" />
      {pct >= 0 ? "+" : ""}{pct.toFixed(1)}% inflation
    </span>
  );
}

function formatRupee(v: number) {
  return `₹${v.toLocaleString("en-IN")}`;
}

const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-lg shadow-lg px-3 py-2 text-xs">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color || p.fill }}>
          {p.name}: <span className="font-bold">{p.value}{p.name?.includes("nflation") || p.name === "%" ? "%" : ""}</span>
        </p>
      ))}
    </div>
  );
};

function FlagAnalyticsSection({ flagRows }: { flagRows: any[] }) {
  if (flagRows.length === 0) return null;

  const withInflation = flagRows.filter(r => getInflationPct(r.flag) != null);

  const inflationData = withInflation.map(r => ({
    label: `#${r.report.id}`,
    fullLabel: `#${r.report.id} · ${r.report.complaintType}`,
    inflation: Number(getInflationPct(r.flag)?.toFixed(1) ?? 0),
    status: r.flag.status,
    budget: r.report.budget ?? 0,
  })).sort((a, b) => b.inflation - a.inflation);

  const budgetAtRisk = flagRows
    .filter(r => r.flag.status === "pending")
    .reduce((sum, r) => sum + (r.report.budget ?? 0), 0);

  const avgInflation = withInflation.length > 0
    ? withInflation.reduce((s, r) => s + (getInflationPct(r.flag) ?? 0), 0) / withInflation.length
    : 0;

  const categoryMap = flagRows.reduce((acc, r) => {
    const cat = FLAG_CATEGORY_LABELS[r.flag.category as keyof typeof FLAG_CATEGORY_LABELS] ?? r.flag.category;
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const categoryData = (Object.entries(categoryMap) as [string, number][])
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const highRisk = flagRows.filter(r => (getInflationPct(r.flag) ?? 0) > 30).length;

  return (
    <div className="space-y-6">
      {/* Analytics KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-t-4 border-t-amber-400">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-3 px-4">
            <CardTitle className="text-xs font-medium text-muted-foreground">Avg Inflation</CardTitle>
            <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <p className="text-xl font-bold text-amber-600">+{avgInflation.toFixed(1)}%</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">across {withInflation.length} flags</p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-red-400">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-3 px-4">
            <CardTitle className="text-xs font-medium text-muted-foreground">High Risk (&gt;30%)</CardTitle>
            <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <p className="text-xl font-bold text-red-600">{highRisk}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">critically inflated reports</p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-orange-400">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-3 px-4">
            <CardTitle className="text-xs font-medium text-muted-foreground">Budget at Risk</CardTitle>
            <IndianRupee className="w-3.5 h-3.5 text-orange-500" />
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <p className="text-xl font-bold text-orange-600">{formatRupee(budgetAtRisk)}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">in pending investigations</p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-purple-400">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-3 px-4">
            <CardTitle className="text-xs font-medium text-muted-foreground">Total Flags</CardTitle>
            <Flag className="w-3.5 h-3.5 text-purple-500" />
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <p className="text-xl font-bold text-purple-600">{flagRows.length}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {flagRows.filter(r => r.flag.status === "pending").length} pending
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Inflation per report bar chart */}
        {inflationData.length > 0 && (
          <Card className="shadow-sm">
            <CardHeader className="border-b bg-muted/30 dark:bg-muted/10 pb-3">
              <CardTitle className="text-sm font-serif flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-primary" /> Inflation % per Flagged Report
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4" style={{ height: Math.max(220, inflationData.length * 44 + 60) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={inflationData}
                  layout="vertical"
                  margin={{ left: 8, right: 40, top: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                  <XAxis
                    type="number"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    stroke="hsl(var(--muted-foreground))"
                    tickFormatter={(v) => `${v}%`}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    width={44}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="bg-popover border border-border rounded-lg shadow-lg px-3 py-2 text-xs space-y-1">
                          <p className="font-semibold text-foreground">{d.fullLabel}</p>
                          <p style={{ color: payload[0].fill }}>
                            Inflation: <span className="font-bold">+{d.inflation}%</span>
                          </p>
                          <p className="text-muted-foreground">
                            Budget: <span className="font-semibold text-foreground">{formatRupee(d.budget)}</span>
                          </p>
                          <p className="text-muted-foreground">
                            Status: <span className="font-semibold text-foreground capitalize">{d.status}</span>
                          </p>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine x={10} stroke="#f59e0b" strokeDasharray="4 2" label={{ value: "10%", fontSize: 9, fill: "#f59e0b", position: "top" }} />
                  <ReferenceLine x={30} stroke="#ef4444" strokeDasharray="4 2" label={{ value: "30%", fontSize: 9, fill: "#ef4444", position: "top" }} />
                  <Bar dataKey="inflation" radius={[0, 4, 4, 0]} barSize={20} name="Inflation">
                    {inflationData.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={
                          entry.inflation > 30 ? "#ef4444"
                          : entry.inflation > 10 ? "#f59e0b"
                          : "#22c55e"
                        }
                      />
                    ))}
                    <LabelList
                      dataKey="inflation"
                      position="right"
                      fontSize={10}
                      fontWeight="bold"
                      formatter={(v: number) => `+${v}%`}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Flag category breakdown pie */}
        {categoryData.length > 0 && (
          <Card className="shadow-sm">
            <CardHeader className="border-b bg-muted/30 dark:bg-muted/10 pb-3">
              <CardTitle className="text-sm font-serif flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" /> Flag Category Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="flex gap-4 items-center h-[220px]">
                <div className="flex-1 h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {categoryData.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const d = payload[0];
                          return (
                            <div className="bg-popover border border-border rounded-lg shadow-lg px-3 py-2 text-xs">
                              <p className="font-semibold text-foreground">{d.name}</p>
                              <p style={{ color: d.payload.fill }}>
                                Flags: <span className="font-bold">{d.value}</span>
                              </p>
                            </div>
                          );
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="shrink-0 space-y-2 text-xs max-w-[150px]">
                  {categoryData.map((entry, i) => (
                    <div key={entry.name} className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ background: PIE_COLORS[i % PIE_COLORS.length] }}
                      />
                      <span className="text-foreground/80 truncate">{entry.name}</span>
                      <span className="font-bold text-foreground ml-auto pl-1">{entry.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Risk threshold legend */}
      <Card className="bg-muted/30 dark:bg-muted/10 border-dashed">
        <CardContent className="py-3 px-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Inflation Thresholds:</span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
              ≤10% — Normal variance
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
              10–30% — Needs review
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
              &gt;30% — High risk / likely misconduct
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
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
    const inflationPct = getInflationPct(flag);
    const isHighRisk = (inflationPct ?? 0) > 30;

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
              <InflationBadge pct={inflationPct} />
            </div>
          </div>

          {/* Budget vs bid comparison */}
          {report.budget != null && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="bg-card rounded-lg border p-2.5 space-y-1">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Approved Budget
                </p>
                <p className="text-sm font-semibold text-foreground flex items-center gap-1">
                  <IndianRupee className="w-3 h-3 text-blue-500" />
                  {formatRupee(report.budget)}
                </p>
              </div>
              <div className="bg-card rounded-lg border p-2.5 space-y-1">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Inflation %
                </p>
                <p className={`text-sm font-semibold flex items-center gap-1 ${
                  isHighRisk ? "text-red-600 dark:text-red-400"
                  : (inflationPct ?? 0) > 10 ? "text-amber-600 dark:text-amber-400"
                  : "text-green-600 dark:text-green-400"
                }`}>
                  <TrendingUp className="w-3 h-3" />
                  {inflationPct != null ? `+${inflationPct.toFixed(1)}%` : "N/A"}
                </p>
              </div>
              <div className="bg-card rounded-lg border p-2.5 space-y-1">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Report Status
                </p>
                <p className="text-sm font-medium text-foreground">{report.status}</p>
              </div>
            </div>
          )}

          {/* Flag metadata */}
          <div className="grid sm:grid-cols-2 gap-2">
            <div className="bg-card rounded-lg border p-2.5 space-y-1">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                Flag Category
              </p>
              <p className="text-sm font-medium text-foreground">
                {FLAG_CATEGORY_LABELS[flag.category as keyof typeof FLAG_CATEGORY_LABELS] ?? flag.category}
              </p>
            </div>
            <div className="bg-card rounded-lg border p-2.5 space-y-1">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                Severity Score
              </p>
              <p className="text-sm font-medium text-foreground">{report.severityScore} / 100</p>
            </div>
          </div>

          {/* Reason */}
          <div className="bg-card rounded-lg border p-2.5 space-y-1">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Citizen's Justification
            </p>
            <p className="text-sm text-foreground/80 italic">"{flag.reason}"</p>
          </div>

          {/* High risk warning */}
          {isHighRisk && (
            <div className="flex items-start gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg p-2.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                Budget inflation of +{inflationPct!.toFixed(1)}% detected — well above the 30% high-risk threshold.
                Cross-check in Transparency Analytics before approving.
              </span>
            </div>
          )}

          {/* Inflation visual bar */}
          {inflationPct != null && (
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span className="flex items-center gap-1"><Scale className="w-3 h-3" /> Budget Inflation Gauge</span>
                <span className="font-semibold">+{inflationPct.toFixed(1)}% of original</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    inflationPct > 30 ? "bg-red-500"
                    : inflationPct > 10 ? "bg-amber-500"
                    : "bg-green-500"
                  }`}
                  style={{ width: `${Math.min(inflationPct, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[9px] text-muted-foreground/70">
                <span>0%</span>
                <span className="text-amber-500">10% (min flag)</span>
                <span className="text-red-500">30% (high risk)</span>
                <span>100%+</span>
              </div>
            </div>
          )}

          {/* Timestamp + actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-muted-foreground">
              Flagged {format(new Date(flag.createdAt), "MMM d, yyyy · HH:mm")}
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
    <div className="space-y-8">
      {/* Summary stat row */}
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

      {/* Analytics section */}
      <FlagAnalyticsSection flagRows={flagRows} />

      {/* Pending flags */}
      {pending.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            Pending Review ({pending.length})
          </h3>
          {pending.map(({ flag, report }, idx) => (
            <FlagCard key={(flag as any).id || idx} flag={flag} report={report} />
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
          {resolved.map(({ flag, report }, idx) => (
            <FlagCard key={(flag as any).id || idx} flag={flag} report={report} />
          ))}
        </div>
      )}
    </div>
  );
}
