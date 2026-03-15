import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart2, TrendingUp, Clock, Users, Building2, AlertTriangle, CheckCircle, AlertCircle } from "lucide-react";
import type { TransparencyProjectRow, ContractorStats, AdminStats } from "@shared/schema";

function formatCurrency(n: number | null | undefined) {
  if (n == null) return "—";
  return `₹${n.toLocaleString("en-IN")}`;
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

type IndicatorLevel = "green" | "yellow" | "red" | "neutral";

function getIndicator(inflationPct: number | null, delayDays: number | null): IndicatorLevel {
  if (inflationPct == null && delayDays == null) return "neutral";
  const inflation = inflationPct ?? 0;
  const delay = delayDays ?? 0;
  if (inflation > 30 || delay > 60) return "red";
  if (inflation > 10 || delay > 14) return "yellow";
  return "green";
}

function StatusBadge({ inflation, delay }: { inflation: number | null; delay: number | null }) {
  const level = getIndicator(inflation, delay);
  if (level === "neutral") {
    return <Badge variant="outline" className="text-muted-foreground">In Progress</Badge>;
  }
  if (level === "green") {
    return (
      <Badge className="bg-green-100 text-green-800 border-green-200 dark:bg-green-500/15 dark:text-green-300 dark:border-green-500/30 gap-1">
        <CheckCircle className="w-3 h-3" /> Good
      </Badge>
    );
  }
  if (level === "yellow") {
    return (
      <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-300 dark:border-yellow-500/30 gap-1">
        <AlertCircle className="w-3 h-3" /> Moderate
      </Badge>
    );
  }
  return (
    <Badge className="bg-red-100 text-red-800 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30 gap-1">
      <AlertTriangle className="w-3 h-3" /> High Risk
    </Badge>
  );
}

function InflationCell({ pct }: { pct: number | null }) {
  if (pct == null) return <span className="text-muted-foreground/50">—</span>;
  const cls = pct > 30 ? "text-red-600 dark:text-red-400 font-semibold" : pct > 10 ? "text-yellow-600 dark:text-yellow-400 font-semibold" : "text-green-600 dark:text-green-400";
  return <span className={cls}>{formatPct(pct)}</span>;
}

function DelayCell({ days }: { days: number | null }) {
  if (days == null) return <span className="text-muted-foreground/50">—</span>;
  const cls = days > 60 ? "text-red-600 dark:text-red-400 font-semibold" : days > 14 ? "text-yellow-600 dark:text-yellow-400 font-semibold" : days <= 0 ? "text-green-600 dark:text-green-400" : "text-muted-foreground";
  return <span className={cls}>{formatDays(days)}</span>;
}

const ALL = "all";

export default function TransparencyAnalytics() {
  const { data: projects, isLoading: loadingProjects } = useQuery<TransparencyProjectRow[]>({
    queryKey: ["/api/transparency/projects"],
  });
  const { data: contractorStats, isLoading: loadingContractors } = useQuery<ContractorStats[]>({
    queryKey: ["/api/transparency/contractors"],
  });
  const { data: adminStats, isLoading: loadingAdmins } = useQuery<AdminStats[]>({
    queryKey: ["/api/transparency/admins"],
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
    return Array.from(new Map(projects.filter(p => p.contractorId).map(p => [p.contractorId, p.contractorName])).entries());
  }, [projects]);

  const admins = useMemo(() => {
    if (!projects) return [];
    return Array.from(new Map(projects.filter(p => p.adminId).map(p => [p.adminId, p.adminName])).entries());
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
    return {
      total: projects.length,
      completed: completed.length,
      avgInflation: withInflation.length ? withInflation.reduce((s, p) => s + p.inflationPct!, 0) / withInflation.length : 0,
      avgDelay: withDelay.length ? withDelay.reduce((s, p) => s + p.delayDays!, 0) / withDelay.length : 0,
    };
  }, [projects]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
          <BarChart2 className="w-8 h-8 text-primary" />
          Transparency Analytics
        </h1>
        <p className="text-muted-foreground mt-1">Public performance dashboard — budget inflation and project delays</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {loadingProjects ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)
        ) : summary ? (
          <>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Total Projects</p>
                <p className="text-3xl font-bold mt-1" data-testid="stat-total-projects">{summary.total}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-3xl font-bold mt-1 text-green-600" data-testid="stat-completed">{summary.completed}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground flex items-center gap-1"><TrendingUp className="w-4 h-4" />Avg Inflation</p>
                <p className={`text-3xl font-bold mt-1 ${summary.avgInflation > 20 ? "text-red-600" : summary.avgInflation > 10 ? "text-yellow-600" : "text-green-600"}`} data-testid="stat-avg-inflation">
                  {formatPct(summary.avgInflation)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground flex items-center gap-1"><Clock className="w-4 h-4" />Avg Delay</p>
                <p className={`text-3xl font-bold mt-1 ${summary.avgDelay > 30 ? "text-red-600" : summary.avgDelay > 7 ? "text-yellow-600" : "text-green-600"}`} data-testid="stat-avg-delay">
                  {summary.avgDelay > 0 ? `+${Math.round(summary.avgDelay)}d` : `${Math.round(summary.avgDelay)}d`}
                </p>
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>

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
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted border-b">
                <tr>
                  {[
                    "Project", "Department", "Contractor", "Administrator",
                    "Est. Budget", "Final Cost", "Inflation %",
                    "Start", "Expected End", "Actual End", "Delay", "Status"
                  ].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {loadingProjects ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 12 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-20" /></td>
                      ))}
                    </tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="px-4 py-8 text-center text-muted-foreground">No projects match the selected filters.</td>
                  </tr>
                ) : (
                  filtered.map(p => {
                    const indicator = getIndicator(p.inflationPct, p.delayDays);
                    const rowBg = indicator === "red" ? "bg-red-50 dark:bg-red-500/10" : indicator === "yellow" ? "bg-yellow-50 dark:bg-yellow-500/10" : "";
                    return (
                      <tr key={p.id} className={`${rowBg} hover:bg-muted transition-colors`} data-testid={`row-project-${p.id}`}>
                        <td className="px-4 py-3 font-medium max-w-[180px]">
                          <span className="line-clamp-2">{p.projectName}</span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Badge variant="outline" className="text-xs">{p.department}</Badge>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{p.contractorName}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{p.adminName}</td>
                        <td className="px-4 py-3 whitespace-nowrap">{formatCurrency(p.estimatedBudget)}</td>
                        <td className="px-4 py-3 whitespace-nowrap">{formatCurrency(p.finalCost)}</td>
                        <td className="px-4 py-3 whitespace-nowrap"><InflationCell pct={p.inflationPct} /></td>
                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{p.startDate}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{p.expectedCompletionDate}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{p.actualCompletionDate ?? "—"}</td>
                        <td className="px-4 py-3 whitespace-nowrap"><DelayCell days={p.delayDays} /></td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusBadge inflation={p.inflationPct} delay={p.delayDays} />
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
        {/* Contractor Stats */}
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
                    <tr key={i}>{Array.from({ length: 4 }).map((_, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>)}</tr>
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

        {/* Admin Stats */}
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
                    <tr key={i}>{Array.from({ length: 4 }).map((_, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>)}</tr>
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
          <span className="flex items-center gap-1.5 text-sm text-green-700"><CheckCircle className="w-4 h-4" /> Green = On-time & low inflation (&lt;10%)</span>
          <span className="flex items-center gap-1.5 text-sm text-yellow-700"><AlertCircle className="w-4 h-4" /> Yellow = Moderate delay (&gt;14d) or inflation (&gt;10%)</span>
          <span className="flex items-center gap-1.5 text-sm text-red-700"><AlertTriangle className="w-4 h-4" /> Red = High delay (&gt;60d) or inflation (&gt;30%)</span>
        </CardContent>
      </Card>
    </div>
  );
}
