import { Report } from "@shared/schema";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  LabelList,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  TrendingUp,
  Activity,
  IndianRupee,
  AlertTriangle,
  MapPin,
  Users,
} from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const STATUS_COLORS: Record<string, string> = {
  "Report Sent":         "#f472b6",
  "Received":            "#60a5fa",
  "Admin Verified":      "#a78bfa",
  "Budget Allocated":    "#f87171",
  "Contractor Selected": "#fbbf24",
  "Work Started":        "#34d399",
  "Work Completed":      "#e879f9",
  "Feedback Submitted":  "#38bdf8",
  "Under Investigation": "#fb923c",
  "Cancelled":           "#94a3b8",
};

const PIE_FALLBACK = ["#3b82f6","#cc3b86","#10b981","#f59e0b","#ef4444","#8b5cf6","#ee7cff"];

const formatRupee = (v: number) =>
  v >= 100000
    ? `₹${(v / 100000).toFixed(1)}L`
    : v >= 1000
    ? `₹${(v / 1000).toFixed(0)}k`
    : `₹${v}`;

function StatCard({
  title, value, sub, icon, color,
}: {
  title: string; value: React.ReactNode; sub: string;
  icon: React.ReactNode; color: string;
}) {
  return (
    <Card className={`hover:shadow-md transition-shadow border-t-4 ${color}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{sub}</p>
      </CardContent>
    </Card>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-lg shadow-lg px-3 py-2 text-xs">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color || p.fill }}>
          {p.name}: <span className="font-bold">{p.value}</span>
        </p>
      ))}
    </div>
  );
};

const BudgetTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-lg shadow-lg px-3 py-2 text-xs">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color || p.fill }}>
          {p.name}: <span className="font-bold">₹{Number(p.value).toLocaleString("en-IN")}</span>
        </p>
      ))}
    </div>
  );
};

export function AdminAnalytics({ reports }: { reports: Report[] }) {
  const { t } = useLanguage();

  const statusCounts = reports.reduce((acc, r) => {
    acc[r.status] = (acc[r.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statusData = Object.entries(statusCounts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const pendingAdmin = (statusCounts["Report Sent"] || 0) + (statusCounts["Received"] || 0);
  const completedReports = (statusCounts["Work Completed"] || 0) + (statusCounts["Feedback Submitted"] || 0);
  const activeProjects = (statusCounts["Budget Allocated"] || 0) + (statusCounts["Contractor Selected"] || 0) + (statusCounts["Work Started"] || 0);
  const underInvestigation = statusCounts["Under Investigation"] || 0;
  const avgSeverity = reports.length > 0
    ? (reports.reduce((s, r) => s + r.severityScore, 0) / reports.length).toFixed(1)
    : "0";

  const totalBudget = reports.reduce((s, r) => s + (r.budget || 0), 0);
  const highSeverity = reports.filter(r => r.severityScore > 70).length;
  const completionRate = reports.length > 0 ? Math.round((completedReports / reports.length) * 100) : 0;

  const areaMap = reports.reduce((acc, r) => {
    acc[r.area] = (acc[r.area] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const topAreas = Object.entries(areaMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([area, count]) => ({ area: area.length > 18 ? area.slice(0, 18) + "…" : area, count }));

  const categoryMap = reports.reduce((acc, r) => {
    if (!acc[r.complaintType]) acc[r.complaintType] = { total: 0, count: 0, budget: 0 };
    acc[r.complaintType].total += r.severityScore;
    acc[r.complaintType].count += 1;
    acc[r.complaintType].budget += r.budget || 0;
    return acc;
  }, {} as Record<string, { total: number; count: number; budget: number }>);

  const categoryData = Object.entries(categoryMap)
    .map(([name, { total, count, budget }]) => ({
      name: name.length > 18 ? name.slice(0, 18) + "…" : name,
      avgSeverity: Math.round(total / count),
      count,
      budget,
    }))
    .sort((a, b) => b.avgSeverity - a.avgSeverity)
    .slice(0, 8);

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* ── KPI Row ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={t("totalReports")}
          value={reports.length}
          sub={`${pendingAdmin} awaiting review`}
          icon={<AlertCircle className="h-4 w-4 text-muted-foreground" />}
          color="border-t-muted"
        />
        <StatCard
          title={t("completedLabel")}
          value={completedReports}
          sub={`${completionRate}% completion rate`}
          icon={<CheckCircle2 className="h-4 w-4 text-green-500" />}
          color="border-t-green-500"
        />
        <StatCard
          title={t("activeProjectsCard")}
          value={activeProjects}
          sub={`${highSeverity} high-severity issues`}
          icon={<Clock className="h-4 w-4 text-blue-500" />}
          color="border-t-blue-500"
        />
        <StatCard
          title="Total Budget Allocated"
          value={`₹${totalBudget.toLocaleString("en-IN")}`}
          sub={`Avg severity: ${avgSeverity}/100`}
          icon={<IndianRupee className="h-4 w-4 text-orange-500" />}
          color="border-t-orange-500"
        />
      </div>

      {/* ── Second KPI Row ───────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-t-4 border-t-pink-400 hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
            <AlertTriangle className="h-4 w-4 text-pink-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pink-600">{pendingAdmin}</div>
            <p className="text-xs text-muted-foreground mt-1">Need admin action</p>
          </CardContent>
        </Card>
        <Card className="border-t-4 border-t-amber-400 hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High Severity</CardTitle>
            <TrendingUp className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{highSeverity}</div>
            <p className="text-xs text-muted-foreground mt-1">Score {">"} 70 / 100</p>
          </CardContent>
        </Card>
        <Card className="border-t-4 border-t-purple-400 hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Areas Affected</CardTitle>
            <MapPin className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{Object.keys(areaMap).length}</div>
            <p className="text-xs text-muted-foreground mt-1">Unique locations</p>
          </CardContent>
        </Card>
        <Card className="border-t-4 border-t-orange-400 hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Under Investigation</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{underInvestigation}</div>
            <p className="text-xs text-muted-foreground mt-1">Flagged by citizens</p>
          </CardContent>
        </Card>
      </div>

      {/* ── Charts Row 1 ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pipeline Status Donut */}
        <Card className="shadow-sm">
          <CardHeader className="border-b bg-muted/30 dark:bg-muted/10">
            <CardTitle className="text-base font-serif flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" /> {t("workflowStatus")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="flex gap-4 items-center h-[260px]">
              <div className="flex-1 h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statusData.map((entry, i) => (
                        <Cell key={i} fill={STATUS_COLORS[entry.name] || PIE_FALLBACK[i % PIE_FALLBACK.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="shrink-0 space-y-1.5 text-xs">
                {statusData.map((entry, i) => (
                  <div key={entry.name} className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ background: STATUS_COLORS[entry.name] || PIE_FALLBACK[i % PIE_FALLBACK.length] }}
                    />
                    <span className="text-foreground/80 truncate max-w-[120px]">{entry.name}</span>
                    <span className="font-bold text-foreground ml-auto pl-2">{entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Reports by Area */}
        <Card className="shadow-sm">
          <CardHeader className="border-b bg-muted/30 dark:bg-muted/10">
            <CardTitle className="text-base font-serif flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary" /> Reports by Area
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topAreas} layout="vertical" margin={{ left: 0, right: 24, top: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                <XAxis type="number" fontSize={10} tickLine={false} axisLine={false} stroke="hsl(var(--muted-foreground))" />
                <YAxis type="category" dataKey="area" fontSize={10} tickLine={false} axisLine={false} width={110} stroke="hsl(var(--muted-foreground))" />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={18} name="Reports">
                  <LabelList dataKey="count" position="right" fontSize={10} fontWeight="bold" fill="#6366f1" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* ── Charts Row 2 ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Avg Severity by Category */}
        <Card className="shadow-sm">
          <CardHeader className="border-b bg-muted/30 dark:bg-muted/10">
            <CardTitle className="text-base font-serif flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" /> {t("severityByCategory")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} margin={{ bottom: 48, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="name"
                  fontSize={9}
                  tickLine={false}
                  axisLine={false}
                  angle={-40}
                  textAnchor="end"
                  interval={0}
                  stroke="hsl(var(--muted-foreground))"
                />
                <YAxis fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} stroke="hsl(var(--muted-foreground))" />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="avgSeverity" radius={[4, 4, 0, 0]} barSize={28} name="Avg Severity">
                  {categoryData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.avgSeverity > 70 ? "#ef4444" : entry.avgSeverity > 35 ? "#f59e0b" : "#22c55e"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Budget by Category */}
        <Card className="shadow-sm">
          <CardHeader className="border-b bg-muted/30 dark:bg-muted/10">
            <CardTitle className="text-base font-serif flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-primary" /> Budget by Category
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 h-[300px]">
            {categoryData.filter(c => c.budget > 0).length === 0 ? (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                No budget data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryData.filter(c => c.budget > 0).sort((a, b) => b.budget - a.budget)}
                  margin={{ bottom: 48, right: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="name"
                    fontSize={9}
                    tickLine={false}
                    axisLine={false}
                    angle={-40}
                    textAnchor="end"
                    interval={0}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <YAxis
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    stroke="hsl(var(--muted-foreground))"
                    tickFormatter={formatRupee}
                  />
                  <Tooltip content={<BudgetTooltip />} />
                  <Bar dataKey="budget" fill="#0ea5e9" radius={[4, 4, 0, 0]} barSize={28} name="Budget" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Resolution progress bar ───────────────────────────────── */}
      <Card className="shadow-sm">
        <CardHeader className="border-b bg-muted/30 dark:bg-muted/10">
          <CardTitle className="text-base font-serif flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-primary" /> Pipeline Overview
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5 pb-6">
          <div className="space-y-3">
            {[
              { label: "Pending Review", count: pendingAdmin, color: "bg-pink-400", total: reports.length },
              { label: "Verified / Funded", count: (statusCounts["Admin Verified"] || 0) + (statusCounts["Budget Allocated"] || 0), color: "bg-purple-400", total: reports.length },
              { label: "In Progress", count: activeProjects, color: "bg-blue-400", total: reports.length },
              { label: "Under Investigation", count: underInvestigation, color: "bg-orange-400", total: reports.length },
              { label: "Completed", count: completedReports, color: "bg-green-500", total: reports.length },
            ].map(({ label, count, color, total }) => {
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-foreground/70">
                    <span>{label}</span>
                    <span className="font-bold text-foreground">{count} <span className="font-normal text-muted-foreground">({pct}%)</span></span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
