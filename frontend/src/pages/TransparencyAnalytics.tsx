import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-user-profile";
import { shouldContinuePolling } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart2, TrendingUp, Clock, Users, Building2,
  AlertTriangle, CheckCircle, AlertCircle, RefreshCw, Wifi,
  Flag, XCircle, Cpu, Package, Hammer,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ReferenceLine,
} from "recharts";
import type { TransparencyProjectRow, ContractorStats, AdminStats } from "@shared/schema";

const POLL_MS = 30_000;

function formatCurrency(n: number | string | null | undefined) {
  if (n == null) return "—";
  const numValue = typeof n === 'string' ? parseFloat(n) : n;
  return `₹${numValue.toLocaleString("en-IN")}`;
}
function formatPct(n: number | null | undefined) {
  if (n == null) return "—";
  return `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;
}
function formatDays(n: number | null | undefined) {
  if (n == null) return "—";
  if (n === 0) return "On time";
  return `${n > 0 ? "+" : ""}${n}d`;
}

type IndicatorLevel = "green" | "yellow" | "red" | "neutral" | "flagged" | "cancelled";
function getIndicator(
  inflationPct: number | null,
  delayDays: number | null,
  reportStatus?: string | null,
): IndicatorLevel {
  if (reportStatus === "Under Investigation") return "flagged";
  if (reportStatus === "Cancelled") return "cancelled";
  if (inflationPct == null && delayDays == null) return "neutral";
  const inflation = inflationPct ?? 0;
  const delay = delayDays ?? 0;
  if (inflation > 30 || delay > 60) return "red";
  if (inflation > 10 || delay > 14) return "yellow";
  return "green";
}

function StatusBadge({
  inflation, delay, reportStatus,
}: {
  inflation: number | null; delay: number | null; reportStatus?: string | null;
}) {
  if (reportStatus === "Under Investigation") {
    return (
      <Badge className="bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30 gap-1">
        <Flag className="w-3 h-3" /> Under Investigation
      </Badge>
    );
  }
  if (reportStatus === "Cancelled") {
    return (
      <Badge className="bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-500/15 dark:text-slate-300 dark:border-slate-500/30 gap-1">
        <XCircle className="w-3 h-3" /> Cancelled
      </Badge>
    );
  }
  const level = getIndicator(inflation, delay);
  if (level === "neutral")
    return <Badge variant="outline" className="text-muted-foreground">In Progress</Badge>;
  if (level === "green")
    return (
      <Badge className="bg-green-100 text-green-800 border-green-200 dark:bg-green-500/15 dark:text-green-300 dark:border-green-500/30 gap-1">
        <CheckCircle className="w-3 h-3" /> Good
      </Badge>
    );
  if (level === "yellow")
    return (
      <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-300 dark:border-yellow-500/30 gap-1">
        <AlertCircle className="w-3 h-3" /> Moderate
      </Badge>
    );
  return (
    <Badge className="bg-red-100 text-red-800 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30 gap-1">
      <AlertTriangle className="w-3 h-3" /> High Risk
    </Badge>
  );
}

function InflationCell({ pct }: { pct: number | null }) {
  if (pct == null) return <span className="text-muted-foreground/50">—</span>;
  const cls =
    pct > 30
      ? "text-red-600 dark:text-red-400 font-semibold"
      : pct > 10
      ? "text-yellow-600 dark:text-yellow-400 font-semibold"
      : "text-green-600 dark:text-green-400";
  return <span className={cls}>{formatPct(pct)}</span>;
}

function DelayCell({ days }: { days: number | null }) {
  if (days == null) return <span className="text-muted-foreground/50">—</span>;
  const cls =
    days > 60
      ? "text-red-600 dark:text-red-400 font-semibold"
      : days > 14
      ? "text-yellow-600 dark:text-yellow-400 font-semibold"
      : days <= 0
      ? "text-green-600 dark:text-green-400"
      : "text-muted-foreground";
  return <span className={cls}>{formatDays(days)}</span>;
}

function inflationBarColor(pct: number) {
  if (pct > 30) return "#ef4444";
  if (pct > 10) return "#eab308";
  return "#22c55e";
}

const ALL = "all";

export default function TransparencyAnalytics() {
  const { data: userData } = useCurrentUser();
  const isAdmin = userData?.profile?.role === "admin";

  const { data: projects, isLoading: loadingProjects, isFetching: fetchingProjects, dataUpdatedAt } =
    useQuery<TransparencyProjectRow[]>({
      queryKey: ["/api/transparency/projects"],
      enabled: isAdmin,
      refetchInterval: (query) => shouldContinuePolling(query.state.error) ? POLL_MS : false,
      refetchOnWindowFocus: isAdmin,
    });
  const { data: contractorStats, isLoading: loadingContractors } = useQuery<ContractorStats[]>({
    queryKey: ["/api/transparency/contractors"],
    enabled: isAdmin,
    refetchInterval: (query) => shouldContinuePolling(query.state.error) ? POLL_MS : false,
    refetchOnWindowFocus: isAdmin,
  });
  const { data: adminStats, isLoading: loadingAdmins } = useQuery<AdminStats[]>({
    queryKey: ["/api/transparency/admins"],
    enabled: isAdmin,
    refetchInterval: (query) => shouldContinuePolling(query.state.error) ? POLL_MS : false,
    refetchOnWindowFocus: isAdmin,
  });


  const [filterContractor, setFilterContractor] = useState(ALL);
  const [filterAdmin, setFilterAdmin] = useState(ALL);
  const [filterDept, setFilterDept] = useState(ALL);
  const [filterDelayMin, setFilterDelayMin] = useState("");
  const [filterDelayMax, setFilterDelayMax] = useState("");
  const [filterInflMin, setFilterInflMin] = useState("");
  const [filterInflMax, setFilterInflMax] = useState("");

  const contractors = useMemo(() => {
    if (!projects) return [];
    return Array.from(
      new Map(projects.filter(p => p.contractorId).map(p => [p.contractorId, p.contractorName])).entries()
    );
  }, [projects]);

  const admins = useMemo(() => {
    if (!projects) return [];
    return Array.from(
      new Map(projects.filter(p => p.adminId).map(p => [p.adminId, p.adminName])).entries()
    );
  }, [projects]);

  const departments = useMemo(() => {
    if (!projects) return [];
    return Array.from(new Set(projects.map(p => p.department)));
  }, [projects]);

  const filtered = useMemo(() => {
    if (!projects) return [];
    return projects.filter(p => {
      if (filterContractor !== ALL && p.contractorId !== filterContractor) return false;
      if (filterAdmin !== ALL && p.adminId !== filterAdmin) return false;
      if (filterDept !== ALL && p.department !== filterDept) return false;
      if (filterDelayMin !== "" && (p.delayDays == null || p.delayDays < Number(filterDelayMin))) return false;
      if (filterDelayMax !== "" && (p.delayDays == null || p.delayDays > Number(filterDelayMax))) return false;
      if (filterInflMin !== "" && (p.inflationPct == null || p.inflationPct < Number(filterInflMin))) return false;
      if (filterInflMax !== "" && (p.inflationPct == null || p.inflationPct > Number(filterInflMax))) return false;
      return true;
    });
  }, [projects, filterContractor, filterAdmin, filterDept, filterDelayMin, filterDelayMax, filterInflMin, filterInflMax]);

  const summary = useMemo(() => {
    if (!projects) return null;
    const completed = projects.filter(p => p.actualCompletionDate);
    const withInflation = completed.filter(p => p.inflationPct != null);
    const withDelay = completed.filter(p => p.delayDays != null);
    const inProgress = projects.filter(p => !p.actualCompletionDate && p.reportStatus !== "Cancelled");
    const underInvestigation = projects.filter(p => p.reportStatus === "Under Investigation");
    const highRisk = projects.filter(p =>
      getIndicator(p.inflationPct, p.delayDays, p.reportStatus) === "red" ||
      getIndicator(p.inflationPct, p.delayDays, p.reportStatus) === "flagged"
    );
    return {
      total: projects.length,
      completed: completed.length,
      inProgress: inProgress.length,
      underInvestigation: underInvestigation.length,
      highRisk: highRisk.length,
      avgInflation: withInflation.length
        ? withInflation.reduce((s, p) => s + p.inflationPct!, 0) / withInflation.length
        : 0,
      avgDelay: withDelay.length
        ? withDelay.reduce((s, p) => s + p.delayDays!, 0) / withDelay.length
        : 0,
    };
  }, [projects]);

  // Department-level chart data
  const deptChartData = useMemo(() => {
    if (!projects) return [];
    const map = new Map<string, { inflations: number[]; delays: number[] }>();
    for (const p of projects) {
      if (!map.has(p.department)) map.set(p.department, { inflations: [], delays: [] });
      if (p.inflationPct != null) map.get(p.department)!.inflations.push(p.inflationPct);
      if (p.delayDays != null) map.get(p.department)!.delays.push(p.delayDays);
    }
    return Array.from(map.entries())
      .map(([dept, { inflations, delays }]) => ({
        dept: dept.length > 18 ? dept.slice(0, 16) + "…" : dept,
        avgInflation: inflations.length
          ? parseFloat((inflations.reduce((a, b) => a + b, 0) / inflations.length).toFixed(1))
          : 0,
        avgDelay: delays.length
          ? Math.round(delays.reduce((a, b) => a + b, 0) / delays.length)
          : 0,
      }))
      .sort((a, b) => b.avgInflation - a.avgInflation);
  }, [projects]);

  const updatedAt = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : null;

  if (!isAdmin) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
        Transparency analytics are available after signing in as an administrator.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <BarChart2 className="w-8 h-8 text-primary" />
            Transparency Analytics
          </h1>
          <p className="text-muted-foreground mt-1">
            Real-time public performance dashboard — budget inflation and project delays
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 rounded-full px-2.5 py-1">
            <Wifi className="w-3 h-3" />
            Live
          </div>
          {fetchingProjects && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <RefreshCw className="w-3 h-3 animate-spin" /> Updating…
            </div>
          )}
          {updatedAt && (
            <span className="text-xs text-muted-foreground">Updated {updatedAt}</span>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {loadingProjects ? (
          Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)
        ) : summary ? (
          <>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Total Projects</p>
                <p className="text-3xl font-bold mt-1" data-testid="stat-total-projects">{summary.total}</p>
                <p className="text-xs text-muted-foreground mt-1">{summary.inProgress} in progress</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-3xl font-bold mt-1 text-green-600" data-testid="stat-completed">{summary.completed}</p>
                <p className="text-xs text-muted-foreground mt-1">of {summary.total} total</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" /> Avg Inflation
                </p>
                <p
                  className={`text-3xl font-bold mt-1 ${
                    summary.avgInflation > 20
                      ? "text-red-600"
                      : summary.avgInflation > 10
                      ? "text-yellow-600"
                      : "text-green-600"
                  }`}
                  data-testid="stat-avg-inflation"
                >
                  {formatPct(summary.avgInflation)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">budget overrun</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-orange-400">
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <Flag className="w-4 h-4 text-orange-500" /> Under Investigation
                </p>
                <p
                  className={`text-3xl font-bold mt-1 ${summary.underInvestigation > 0 ? "text-orange-600" : "text-muted-foreground"}`}
                  data-testid="stat-under-investigation"
                >
                  {summary.underInvestigation}
                </p>
                <p className="text-xs text-muted-foreground mt-1">flagged by citizens</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-red-400">
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4 text-red-500" /> High Risk
                </p>
                <p
                  className={`text-3xl font-bold mt-1 ${summary.highRisk > 0 ? "text-red-600" : "text-green-600"}`}
                  data-testid="stat-high-risk"
                >
                  {summary.highRisk}
                </p>
                <p className="text-xs text-muted-foreground mt-1">inflation &gt;30% or flagged</p>
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>

      {/* Department Chart */}
      {deptChartData.length > 0 && (
        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="w-4 h-4 text-red-500" />
                Avg Budget Inflation by Department
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={deptChartData} margin={{ top: 4, right: 8, left: 0, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="dept"
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    angle={-35}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    tickFormatter={v => `${v}%`}
                  />
                  <Tooltip
                    formatter={(v: number) => [`${v.toFixed(1)}%`, "Avg Inflation"]}
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      color: "hsl(var(--foreground))",
                    }}
                  />
                  <ReferenceLine y={10} stroke="#eab308" strokeDasharray="3 3" label={{ value: "10%", fill: "#eab308", fontSize: 10 }} />
                  <ReferenceLine y={30} stroke="#ef4444" strokeDasharray="3 3" label={{ value: "30%", fill: "#ef4444", fontSize: 10 }} />
                  <Bar dataKey="avgInflation" radius={[4, 4, 0, 0]}>
                    {deptChartData.map((entry, i) => (
                      <Cell key={i} fill={inflationBarColor(entry.avgInflation)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock className="w-4 h-4 text-amber-500" />
                Avg Delay by Department (days)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={deptChartData} margin={{ top: 4, right: 8, left: 0, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="dept"
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    angle={-35}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickFormatter={v => `${v}d`} />
                  <Tooltip
                    formatter={(v: number) => [`${v}d`, "Avg Delay"]}
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      color: "hsl(var(--foreground))",
                    }}
                  />
                  <ReferenceLine y={14} stroke="#eab308" strokeDasharray="3 3" label={{ value: "14d", fill: "#eab308", fontSize: 10 }} />
                  <ReferenceLine y={60} stroke="#ef4444" strokeDasharray="3 3" label={{ value: "60d", fill: "#ef4444", fontSize: 10 }} />
                  <Bar dataKey="avgDelay" radius={[4, 4, 0, 0]}>
                    {deptChartData.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={entry.avgDelay > 60 ? "#ef4444" : entry.avgDelay > 14 ? "#eab308" : "#22c55e"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Contractor</Label>
              <Select value={filterContractor} onValueChange={setFilterContractor}>
                <SelectTrigger data-testid="filter-contractor" className="text-sm">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All Contractors</SelectItem>
                  {contractors.map(([id, name]) => (
                    <SelectItem key={id!} value={id!}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Administrator</Label>
              <Select value={filterAdmin} onValueChange={setFilterAdmin}>
                <SelectTrigger data-testid="filter-admin" className="text-sm">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All Admins</SelectItem>
                  {admins.map(([id, name]) => (
                    <SelectItem key={id!} value={id!}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Department</Label>
              <Select value={filterDept} onValueChange={setFilterDept}>
                <SelectTrigger data-testid="filter-department" className="text-sm">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All Departments</SelectItem>
                  {departments.map(d => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Delay Min (days)</Label>
              <Input
                data-testid="filter-delay-min"
                type="number"
                placeholder="e.g. 0"
                value={filterDelayMin}
                onChange={e => setFilterDelayMin(e.target.value)}
                className="text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Delay Max (days)</Label>
              <Input
                data-testid="filter-delay-max"
                type="number"
                placeholder="e.g. 90"
                value={filterDelayMax}
                onChange={e => setFilterDelayMax(e.target.value)}
                className="text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Inflation Min (%)</Label>
              <Input
                data-testid="filter-inflation-min"
                type="number"
                placeholder="e.g. 10"
                value={filterInflMin}
                onChange={e => setFilterInflMin(e.target.value)}
                className="text-sm"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Projects Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Government Projects ({filtered.length})
            {filtered.length !== projects?.length && (
              <Badge variant="outline" className="text-xs font-normal">filtered from {projects?.length}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted border-b">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">Project</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">Dept</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">Contractor</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">
                    <span className="flex items-center gap-1"><Cpu className="w-3.5 h-3.5 text-primary" />AI Estimate</span>
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">
                    <span className="flex items-center gap-1"><Package className="w-3.5 h-3.5 text-blue-500" />Material</span>
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">
                    <span className="flex items-center gap-1"><Hammer className="w-3.5 h-3.5 text-orange-500" />Labour</span>
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">Admin Budget</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">Contractor Bid</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">Inflation %</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">Inflation Status</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">Start</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">Expected End</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">Delay</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loadingProjects ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 14 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-20" /></td>
                      ))}
                    </tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={14} className="px-4 py-8 text-center text-muted-foreground">
                      No projects match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map(p => {
                    const isLive = Number(p.id) >= 10000;
                    const hasAiData = p.aiEstimatedCost != null;

                    // For inflation: prefer the stored value (computed from AI estimate),
                    // fall back to the computed inflationPct (from finalCost vs estimatedBudget)
                    const displayInflation = p.storedInflationPct ?? p.inflationPct;

                    const indicator = getIndicator(displayInflation, p.delayDays, p.reportStatus);
                    const isUnderInvestigation =
                      p.reportStatus === "Under Investigation" ||
                      p.inflationStatus === "Under Investigation";
                    const rowBg =
                      isUnderInvestigation
                        ? "bg-orange-50 dark:bg-orange-500/10"
                        : p.reportStatus === "Cancelled"
                        ? "bg-slate-50 dark:bg-slate-500/10 opacity-70"
                        : indicator === "red"
                        ? "bg-red-50 dark:bg-red-500/10"
                        : indicator === "yellow"
                        ? "bg-yellow-50 dark:bg-yellow-500/10"
                        : "";

                    return (
                      <tr
                        key={p.id}
                        className={`${rowBg} hover:bg-muted transition-colors`}
                        data-testid={`row-project-${p.id}`}
                      >
                        {/* Project name */}
                        <td className="px-4 py-3 font-medium max-w-[160px]">
                          <div className="flex items-start gap-1.5">
                            <span className="line-clamp-2">{p.projectName}</span>
                            {isLive && (
                              <Badge className="text-[9px] px-1 py-0 h-4 bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 shrink-0">
                                LIVE
                              </Badge>
                            )}
                          </div>
                        </td>

                        {/* Dept */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Badge variant="outline" className="text-xs">{p.department}</Badge>
                        </td>

                        {/* Contractor */}
                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{p.contractorName}</td>

                        {/* AI Estimate */}
                        <td className="px-4 py-3 whitespace-nowrap" data-testid={`ai-estimate-${p.id}`}>
                          {hasAiData ? (
                            <span className="font-mono font-semibold text-primary">
                              {formatCurrency(p.aiEstimatedCost)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/40">—</span>
                          )}
                        </td>

                        {/* Material Cost */}
                        <td className="px-4 py-3 whitespace-nowrap" data-testid={`material-cost-${p.id}`}>
                          {hasAiData ? (
                            <span className="font-mono text-blue-600 dark:text-blue-400">
                              {formatCurrency(p.materialCost)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/40">—</span>
                          )}
                        </td>

                        {/* Labour Cost */}
                        <td className="px-4 py-3 whitespace-nowrap" data-testid={`labor-cost-${p.id}`}>
                          {hasAiData ? (
                            <span className="font-mono text-orange-600 dark:text-orange-400">
                              {formatCurrency(p.laborCost)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/40">—</span>
                          )}
                        </td>

                        {/* Admin Budget */}
                        <td className="px-4 py-3 whitespace-nowrap" data-testid={`admin-budget-${p.id}`}>
                          {hasAiData ? (
                            <span className="font-mono">{formatCurrency(p.adminBudget)}</span>
                          ) : (
                            <span className="font-mono">{formatCurrency(p.estimatedBudget)}</span>
                          )}
                        </td>

                        {/* Contractor Bid / Final Cost */}
                        <td className="px-4 py-3 whitespace-nowrap" data-testid={`final-cost-${p.id}`}>
                          {formatCurrency(Number(p.finalCost))}
                        </td>

                        {/* Inflation % */}
                        <td className="px-4 py-3 whitespace-nowrap" data-testid={`inflation-pct-${p.id}`}>
                          <InflationCell pct={displayInflation} />
                        </td>

                        {/* Inflation Status badge */}
                        <td className="px-4 py-3 whitespace-nowrap" data-testid={`inflation-status-${p.id}`}>
                          {hasAiData && p.inflationStatus ? (
                            p.inflationStatus === "Under Investigation" ? (
                              <Badge className="bg-red-100 text-red-800 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30 gap-1 text-[10px]">
                                <AlertTriangle className="w-3 h-3" /> Under Investigation
                              </Badge>
                            ) : (
                              <Badge className="bg-green-100 text-green-800 border-green-200 dark:bg-green-500/15 dark:text-green-300 dark:border-green-500/30 gap-1 text-[10px]">
                                <CheckCircle className="w-3 h-3" /> Normal
                              </Badge>
                            )
                          ) : (
                            <span className="text-muted-foreground/40">—</span>
                          )}
                        </td>

                        {/* Dates */}
                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{p.startDate}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{p.expectedCompletionDate}</td>
                        <td className="px-4 py-3 whitespace-nowrap"><DelayCell days={p.delayDays} /></td>

                        {/* Overall status */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusBadge
                            inflation={displayInflation}
                            delay={p.delayDays}
                            reportStatus={isUnderInvestigation ? "Under Investigation" : p.reportStatus}
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Role Performance */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="w-5 h-5" />
              Contractor Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="bg-muted border-b">
                <tr>
                  <th className="text-left px-4 py-2 font-medium text-muted-foreground">Contractor</th>
                  <th className="text-left px-4 py-2 font-medium text-muted-foreground">Projects</th>
                  <th className="text-left px-4 py-2 font-medium text-muted-foreground">Avg Delay</th>
                  <th className="text-left px-4 py-2 font-medium text-muted-foreground">Avg Inflation</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loadingContractors ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 4 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>
                      ))}
                    </tr>
                  ))
                ) : !contractorStats?.length ? (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">No data</td></tr>
                ) : (
                  contractorStats.map(c => (
                    <tr key={c.contractorId} className="hover:bg-muted" data-testid={`row-contractor-${c.contractorId}`}>
                      <td className="px-4 py-3 font-medium">{c.contractorName}</td>
                      <td className="px-4 py-3">{c.totalProjects}</td>
                      <td className="px-4 py-3"><DelayCell days={Math.round(c.avgDelayDays)} /></td>
                      <td className="px-4 py-3"><InflationCell pct={c.avgInflationPct} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="w-5 h-5" />
              Administrator Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="bg-muted border-b">
                <tr>
                  <th className="text-left px-4 py-2 font-medium text-muted-foreground">Administrator</th>
                  <th className="text-left px-4 py-2 font-medium text-muted-foreground">Projects</th>
                  <th className="text-left px-4 py-2 font-medium text-muted-foreground">Avg Delay</th>
                  <th className="text-left px-4 py-2 font-medium text-muted-foreground">Inflation Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loadingAdmins ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 4 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>
                      ))}
                    </tr>
                  ))
                ) : !adminStats?.length ? (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">No data</td></tr>
                ) : (
                  adminStats.map(a => (
                    <tr key={a.adminId} className="hover:bg-muted" data-testid={`row-admin-${a.adminId}`}>
                      <td className="px-4 py-3 font-medium">{a.adminName}</td>
                      <td className="px-4 py-3">{a.supervisedProjects}</td>
                      <td className="px-4 py-3"><DelayCell days={Math.round(a.avgDelayDays)} /></td>
                      <td className="px-4 py-3"><InflationCell pct={a.avgInflationPct} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      {/* Legend */}
      <Card className="bg-muted border-dashed">
        <CardContent className="p-4 flex flex-wrap gap-4 items-center">
          <span className="text-sm font-medium text-muted-foreground">Visual Indicators:</span>
          <span className="flex items-center gap-1.5 text-sm text-green-700 dark:text-green-400">
            <CheckCircle className="w-4 h-4" /> Green = On-time &amp; low inflation (&lt;10%)
          </span>
          <span className="flex items-center gap-1.5 text-sm text-yellow-700 dark:text-yellow-400">
            <AlertCircle className="w-4 h-4" /> Yellow = Moderate delay (&gt;14d) or inflation (&gt;10%)
          </span>
          <span className="flex items-center gap-1.5 text-sm text-red-700 dark:text-red-400">
            <AlertTriangle className="w-4 h-4" /> Red = High delay (&gt;60d) or inflation (&gt;30%)
          </span>
          <span className="flex items-center gap-1.5 text-sm text-blue-700 dark:text-blue-400">
            <Wifi className="w-3 h-3" /> LIVE = Derived from real active reports
          </span>
        </CardContent>
      </Card>
    </div>
  );
}
