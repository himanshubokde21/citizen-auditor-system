import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen, LayoutDashboard, FileText, ShieldCheck, BarChart2,
  ShieldAlert, CheckCircle, ChevronRight, Users, TrendingUp,
  Clock, AlertTriangle, Map, Layers, Flag, Lock, ArrowRight,
  Star, MessageSquare, DollarSign, Wrench, Eye,
} from "lucide-react";

// ── Reusable section wrapper ─────────────────────────────────────────────────
function Section({
  id,
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  id: string;
  icon: any;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 space-y-4">
      <div className="flex items-center gap-3 pb-2 border-b">
        <div className="p-2 rounded-lg bg-primary/10">
          <Icon className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-foreground">{title}</h2>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

// ── Mock UI preview wrapper ──────────────────────────────────────────────────
function UIPreview({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border bg-muted/30 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2 bg-muted border-b">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-400/70" />
          <div className="w-3 h-3 rounded-full bg-yellow-400/70" />
          <div className="w-3 h-3 rounded-full bg-green-400/70" />
        </div>
        <span className="text-xs text-muted-foreground">CivicAudit — Admin View</span>
      </div>
      <div className="p-4">{children}</div>
      <div className="px-4 py-2.5 bg-muted/50 border-t">
        <p className="text-xs text-muted-foreground italic">{caption}</p>
      </div>
    </div>
  );
}

// ── Step card ────────────────────────────────────────────────────────────────
function StepCard({
  step,
  title,
  description,
  icon: Icon,
  color,
}: {
  step: number;
  title: string;
  description: string;
  icon: any;
  color: string;
}) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 ${color}`}>
          {step}
        </div>
        {step < 6 && <div className="w-0.5 flex-1 bg-border mt-2" />}
      </div>
      <div className="pb-6 flex-1">
        <div className="flex items-center gap-2 mb-1">
          <Icon className="w-4 h-4 text-muted-foreground" />
          <h4 className="font-semibold text-foreground">{title}</h4>
        </div>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────
export default function AdminUserGuide() {
  const sections = [
    { id: "overview", label: "Dashboard Overview", icon: LayoutDashboard },
    { id: "reports", label: "Managing Reports", icon: FileText },
    { id: "analytics", label: "Analytics Dashboard", icon: BarChart2 },
    { id: "corruption", label: "Corruption Monitoring", icon: ShieldAlert },
    { id: "ledger", label: "Public Ledger", icon: ShieldCheck },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-10">
      {/* Page header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-primary/10">
            <BookOpen className="w-7 h-7 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Admin User Guide</h1>
            <p className="text-muted-foreground">
              Complete reference for managing CivicAudit as a government administrator
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <Badge variant="outline" className="gap-1 text-xs">
            <Lock className="w-3 h-3" /> Admin Only
          </Badge>
          <Badge variant="outline" className="gap-1 text-xs text-green-700 dark:text-green-400 border-green-300 dark:border-green-500/40">
            <CheckCircle className="w-3 h-3" /> Up to date
          </Badge>
        </div>
      </div>

      {/* Table of contents */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Layers className="w-4 h-4" /> Table of Contents
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {sections.map(({ id, label, icon: Icon }) => (
              <a
                key={id}
                href={`#${id}`}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg border bg-muted/30 hover:bg-muted transition-colors text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                <Icon className="w-4 h-4 shrink-0 text-primary" />
                {label}
                <ChevronRight className="w-3 h-3 ml-auto" />
              </a>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ── Section 1: Dashboard Overview ─────────────────────────────────── */}
      <Section
        id="overview"
        icon={LayoutDashboard}
        title="Admin Dashboard Overview"
        subtitle="What the dashboard is for and how to navigate it"
      >
        <p className="text-muted-foreground">
          The <strong className="text-foreground">Admin Dashboard</strong> is your central control panel for all
          civic infrastructure reports. From here you can review incoming citizen complaints, verify their
          authenticity, allocate budgets, assign contractors, and track progress end-to-end using the
          blockchain-backed audit trail.
        </p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { icon: FileText, label: "Review Reports", desc: "Browse all submitted citizen reports with severity scores and AI summaries." },
            { icon: CheckCircle, label: "Verify Complaints", desc: "Authenticate reports and advance them through the approval workflow." },
            { icon: Users, label: "Assign Contractors", desc: "Select contractors from bids or assign directly to verified projects." },
            { icon: BarChart2, label: "Monitor Analytics", desc: "Track inflation, delays, and contractor performance in real time." },
            { icon: ShieldAlert, label: "Corruption Indicators", desc: "Automated flags for single-bid contracts, direct assignments, and fund misuse." },
            { icon: Map, label: "Geo Map View", desc: "See all active complaints plotted on an interactive map of India." },
          ].map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border bg-card">
              <CardContent className="p-4 flex gap-3">
                <div className="p-2 rounded-lg bg-primary/10 h-fit">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-sm text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <UIPreview caption="The admin dashboard shows a live feed of all reports, sorted by newest. Each card shows the severity score, complaint type, area, and current status pipeline.">
          <div className="space-y-2">
            <div className="flex items-center justify-between mb-3">
              <span className="font-semibold text-sm text-foreground">All Reports</span>
              <div className="flex gap-2">
                <Badge className="bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300 text-xs">3 High</Badge>
                <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 text-xs">5 Medium</Badge>
                <Badge className="bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300 text-xs">2 Low</Badge>
              </div>
            </div>
            {[
              { area: "Delhi North", type: "Water Leakage", score: 85, status: "Admin Verified", color: "bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300" },
              { area: "Mumbai Ward 7", type: "Broken Road", score: 60, status: "Budget Allocated", color: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300" },
              { area: "Chennai South", type: "Sewage Overflow", score: 70, status: "Work Started", color: "bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300" },
            ].map((r) => (
              <div key={r.area} className="flex items-center gap-3 p-2.5 rounded-lg border bg-card">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${r.score > 70 ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                  {r.score}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">{r.area}</p>
                  <p className="text-xs text-muted-foreground">{r.type}</p>
                </div>
                <Badge className={`text-xs shrink-0 ${r.color}`}>{r.status}</Badge>
              </div>
            ))}
          </div>
        </UIPreview>
      </Section>

      {/* ── Section 2: Managing Reports ───────────────────────────────────── */}
      <Section
        id="reports"
        icon={FileText}
        title="Managing Reports"
        subtitle="Step-by-step workflow for processing a citizen complaint"
      >
        <p className="text-muted-foreground">
          Every civic complaint submitted by a citizen follows a structured 6-step pipeline. As an admin,
          you control each stage — from initial review to final feedback collection.
        </p>

        <Card>
          <CardContent className="p-6">
            <StepCard step={1} icon={Eye} color="bg-blue-500" title="Review New Report"
              description="Open the report from the Dashboard. Read the citizen's description, estimated impact, and the AI-generated summary. Check the severity score (0–100) to prioritise urgent cases." />
            <StepCard step={2} icon={CheckCircle} color="bg-purple-500" title="Verify Report Authenticity"
              description="Click 'Mark as Received' then 'Admin Verified' to confirm the complaint is legitimate. This advances the report's blockchain hash chain — every status change is immutable." />
            <StepCard step={3} icon={DollarSign} color="bg-amber-500" title="Allocate Budget"
              description="Enter the approved government budget for the repair. Set the estimated duration and required skills. This publishes the project to the Contractor Marketplace." />
            <StepCard step={4} icon={Users} color="bg-orange-500" title="Select Contractor"
              description="Review bids submitted by certified contractors. Compare bid amounts, timelines, and contractor performance history. Accept the best bid or assign directly if urgent." />
            <StepCard step={5} icon={Wrench} color="bg-teal-500" title="Monitor Progress"
              description="Once the contractor marks 'Work Started', track their progress notes in real time. You can update status to 'Work Completed' when the contractor reports completion." />
            <StepCard step={6} icon={Star} color="bg-green-500" title="Collect Citizen Feedback"
              description="After work is completed, the citizen receives a prompt to rate the repair (1–5 stars) and leave written feedback. This score feeds into contractor performance analytics." />
          </CardContent>
        </Card>

        <UIPreview caption="Status pipeline tracker shown on each report card. The highlighted step shows the current position in the workflow — click any step to jump to the action required.">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-foreground mb-3">Report #46 — Chennai South: Sewage Overflow</p>
            <div className="flex items-center gap-1 overflow-x-auto pb-1 flex-wrap gap-y-2">
              {[
                { label: "Report Sent", done: true },
                { label: "Received", done: true },
                { label: "Verified", done: true },
                { label: "Budget Set", done: true },
                { label: "Work Started", done: true, active: true },
                { label: "Completed", done: false },
                { label: "Feedback", done: false },
              ].map((step, i, arr) => (
                <div key={step.label} className="flex items-center gap-1">
                  <div className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                    step.active
                      ? "bg-primary text-primary-foreground"
                      : step.done
                      ? "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300"
                      : "bg-muted text-muted-foreground"
                  }`}>
                    {step.done && !step.active && <CheckCircle className="w-3 h-3 inline mr-1" />}
                    {step.label}
                  </div>
                  {i < arr.length - 1 && <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />}
                </div>
              ))}
            </div>
          </div>
        </UIPreview>
      </Section>

      {/* ── Section 3: Analytics Dashboard ───────────────────────────────── */}
      <Section
        id="analytics"
        icon={BarChart2}
        title="Admin Analytics Dashboard"
        subtitle="Understanding the Transparency Analytics metrics"
      >
        <p className="text-muted-foreground">
          Navigate to <strong className="text-foreground">Transparency Analytics</strong> from the sidebar.
          The dashboard combines historical project records with live data derived from active reports,
          auto-refreshing every 30 seconds.
        </p>

        <div className="grid sm:grid-cols-2 gap-4">
          {[
            {
              icon: CheckCircle,
              color: "text-green-600",
              bg: "bg-green-50 dark:bg-green-500/10",
              title: "Project Completion Rate",
              desc: "Shows the ratio of completed projects vs total. A healthy dashboard should have >70% completed. Projects marked 'Work Completed' or 'Feedback Submitted' count as done.",
            },
            {
              icon: TrendingUp,
              color: "text-red-600",
              bg: "bg-red-50 dark:bg-red-500/10",
              title: "Budget Inflation %",
              desc: "Calculated as (Final Cost − Estimated Budget) / Estimated Budget × 100. Green < 10%, Yellow 10–30%, Red > 30%. High inflation triggers automatic corruption flags.",
            },
            {
              icon: Clock,
              color: "text-amber-600",
              bg: "bg-amber-50 dark:bg-amber-500/10",
              title: "Delay Tracking",
              desc: "Days between Expected Completion Date and Actual Completion Date. Negative means early. Delays > 60 days are highlighted red and increase the contractor's risk score.",
            },
            {
              icon: Users,
              color: "text-blue-600",
              bg: "bg-blue-50 dark:bg-blue-500/10",
              title: "Contractor Performance",
              desc: "Aggregate stats per contractor — total projects, average delay, and average inflation. Poor performers appear red. Use this to avoid repeat assignment of risky contractors.",
            },
          ].map(({ icon: Icon, color, bg, title, desc }) => (
            <Card key={title}>
              <CardContent className="p-4 flex gap-3">
                <div className={`p-2.5 rounded-lg h-fit ${bg}`}>
                  <Icon className={`w-5 h-5 ${color}`} />
                </div>
                <div>
                  <p className="font-semibold text-sm text-foreground">{title}</p>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <UIPreview caption="The Transparency Analytics bar chart shows avg. budget inflation by department. Red bars (>30%) indicate departments with systemic overruns. The LIVE badge marks rows derived from active reports.">
          <div className="space-y-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-foreground">Avg Budget Inflation by Department</span>
              <div className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 rounded-full px-2 py-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                Live
              </div>
            </div>
            {[
              { dept: "Sanitation", pct: 62, color: "bg-red-500" },
              { dept: "Public Works", pct: 30, color: "bg-amber-500" },
              { dept: "Heritage", pct: 15, color: "bg-amber-400" },
              { dept: "Electrical", pct: 4, color: "bg-green-500" },
              { dept: "Parks", pct: -3, color: "bg-green-400" },
            ].map(({ dept, pct, color }) => (
              <div key={dept} className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-20 shrink-0">{dept}</span>
                <div className="flex-1 h-5 bg-muted rounded overflow-hidden">
                  <div
                    className={`h-full rounded ${color} flex items-center px-2`}
                    style={{ width: `${Math.max(4, Math.abs(pct) * 1.3)}%` }}
                  >
                    <span className="text-[10px] text-white font-bold">{pct > 0 ? `+${pct}%` : `${pct}%`}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </UIPreview>
      </Section>

      {/* ── Section 4: Corruption Monitoring ─────────────────────────────── */}
      <Section
        id="corruption"
        icon={ShieldAlert}
        title="Corruption Monitoring"
        subtitle="Understanding and acting on automated corruption detection"
      >
        <p className="text-muted-foreground">
          Navigate to <strong className="text-foreground">Anti-Corruption</strong> from the sidebar.
          The system runs automated checks on all project data and generates a live{" "}
          <strong className="text-foreground">Public Trust Score (0–100)</strong> — the lower the score,
          the more corruption indicators are present.
        </p>

        <div className="grid sm:grid-cols-2 gap-4">
          {[
            {
              icon: AlertTriangle,
              color: "text-red-600",
              bg: "bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30",
              badge: "High Risk",
              badgeColor: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
              title: "Corruption Risk Badge",
              desc: "Each report with >30% budget inflation or direct contractor assignment (bypassing bidding) gets a red corruption risk badge. These auto-appear on the Dashboard and in Anti-Corruption view.",
            },
            {
              icon: Flag,
              color: "text-amber-600",
              bg: "bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30",
              badge: "Whistleblower",
              badgeColor: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
              title: "Whistleblower Flags",
              desc: "Citizens can anonymously flag any report as suspicious. Categories include: budget inflation, favouritism, and poor quality. Flags stack — three or more flags on one report triggers an alert.",
            },
            {
              icon: Users,
              color: "text-purple-600",
              bg: "bg-purple-50 dark:bg-purple-500/10 border-purple-200 dark:border-purple-500/30",
              badge: "Concentration",
              badgeColor: "bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300",
              title: "Contractor Concentration",
              desc: "If one contractor holds >60% of all active projects, a concentration alert is raised. This indicates potential monopolistic favouritism. The Anti-Corruption page shows the exact percentage breakdown.",
            },
            {
              icon: ShieldAlert,
              color: "text-orange-600",
              bg: "bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/30",
              badge: "Direct Assignment",
              badgeColor: "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
              title: "Direct Assignment Warnings",
              desc: "Whenever a contractor is assigned without going through the bid process, the system logs it as a Direct Assignment. These are tracked and contribute to lowering the Public Trust Score.",
            },
          ].map(({ icon: Icon, color, bg, badge, badgeColor, title, desc }) => (
            <Card key={title} className={`border ${bg}`}>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Icon className={`w-4 h-4 ${color}`} />
                  <span className="font-semibold text-sm text-foreground">{title}</span>
                  <Badge className={`text-xs ml-auto ${badgeColor}`}>{badge}</Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <UIPreview caption="The Anti-Corruption panel shows the live Public Trust Score (0–100), a breakdown of flagged reports, and contractor concentration. Scores below 50 indicate systemic issues requiring review.">
          <div className="space-y-3">
            <div className="flex items-center gap-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30">
              <div className="text-4xl font-black text-amber-600 font-mono shrink-0">40<span className="text-sm font-normal text-muted-foreground">/100</span></div>
              <div>
                <p className="font-semibold text-sm text-foreground">Public Trust Score</p>
                <p className="text-xs text-muted-foreground">Moderate risk — 4 direct assignments, 1 contractor holds 100% of projects</p>
              </div>
              <Badge className="ml-auto bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">Moderate Risk</Badge>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: "Flagged Reports", val: "0", color: "text-green-600" },
                { label: "Single-Bid Contracts", val: "0", color: "text-green-600" },
                { label: "Direct Assignments", val: "4", color: "text-amber-600" },
              ].map(({ label, val, color }) => (
                <div key={label} className="p-2 rounded-lg border bg-card">
                  <p className={`text-xl font-bold ${color}`}>{val}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </UIPreview>
      </Section>

      {/* ── Section 5: Public Transparency Ledger ────────────────────────── */}
      <Section
        id="ledger"
        icon={ShieldCheck}
        title="Public Transparency Ledger"
        subtitle="How the blockchain audit trail ensures immutability and accountability"
      >
        <p className="text-muted-foreground">
          Every report in CivicAudit is stored as a{" "}
          <strong className="text-foreground">blockchain-style chain of hashes</strong>. Each status update
          produces a new <code className="bg-muted px-1 rounded text-xs">currentHash</code> derived from the
          previous hash and the new data — making historical tampering detectable and impossible to hide.
        </p>

        <div className="grid sm:grid-cols-3 gap-4">
          {[
            {
              icon: Lock,
              title: "Immutable Record",
              desc: "Once a report's status changes, the hash chain is updated and cannot be reversed. Any attempt to alter past records breaks the chain and is immediately visible.",
            },
            {
              icon: Eye,
              title: "Full Public Access",
              desc: "Citizens can browse every report, bid, and status update in the Public Ledger without logging in. The entire audit trail is publicly readable.",
            },
            {
              icon: CheckCircle,
              title: "Blockchain Verification",
              desc: "The system continuously verifies the integrity of the entire hash chain. A green 'Valid' badge in the ledger confirms no tampering has occurred.",
            },
          ].map(({ icon: Icon, title, desc }) => (
            <Card key={title}>
              <CardContent className="p-4 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <p className="font-semibold text-sm text-foreground">{title}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <UIPreview caption="The Public Ledger lists all reports with their blockchain hash, bid history, and a contractor banner once assigned. The green 'Chain Valid' badge confirms data integrity across all records.">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">Public Audit Trail</span>
              <Badge className="bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300 text-xs gap-1">
                <CheckCircle className="w-3 h-3" /> Chain Valid
              </Badge>
            </div>
            {[
              { area: "Pune Metro", type: "graffiti", hash: "9f747e4e…aa0a", status: "Feedback Submitted", color: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300" },
              { area: "Kolkata West", type: "broken bench", hash: "7d317c70…d55", status: "Work Completed", color: "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-500/15 dark:text-fuchsia-300" },
              { area: "Chennai South", type: "sewage overflow", hash: "898592d4…71a", status: "Work Started", color: "bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300" },
            ].map((r) => (
              <div key={r.area} className="rounded-lg border bg-card p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-foreground">{r.area}</p>
                    <p className="text-xs text-muted-foreground capitalize">{r.type}</p>
                    <p className="text-[10px] font-mono text-muted-foreground/60 mt-1">hash: {r.hash}</p>
                  </div>
                  <Badge className={`text-xs shrink-0 ${r.color}`}>{r.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </UIPreview>

        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-4 flex gap-3 items-start">
            <div className="p-2 rounded-lg bg-primary/10 shrink-0">
              <MessageSquare className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-sm text-foreground">Tip: Chain Verification</p>
              <p className="text-xs text-muted-foreground mt-1">
                You can manually trigger a blockchain re-verification from the Public Ledger page by clicking
                the <strong>Verify Chain</strong> button at the top. If any block shows as invalid, the affected
                report ID will be listed so you can investigate further.
              </p>
            </div>
          </CardContent>
        </Card>
      </Section>

      {/* Footer */}
      <div className="border-t pt-6 text-center text-xs text-muted-foreground pb-4">
        CivicAudit Admin Guide · For support contact your system administrator
      </div>
    </div>
  );
}
