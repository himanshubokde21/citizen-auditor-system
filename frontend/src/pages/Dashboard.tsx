import { useCurrentUser } from "@/hooks/use-user-profile";
import { useReports, useMyReports, useMyBids, useFlagCounts, useAdminFlags } from "@/hooks/use-reports";
import { ReportCard } from "@/components/ReportCard";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Plus, Loader2, Filter, X, Gavel, Hourglass, CheckCircle2, AlertCircle, Flag, ArrowUpRight, MapPinned, Sparkles } from "lucide-react";
import { AssignContractorDialog } from "@/components/AssignContractorDialog";
import { useState, useMemo } from "react";
import { Report } from "@shared/schema";
import { AdminAnalytics } from "@/components/AdminAnalytics";
import { AdminTranslationTable } from "@/components/AdminTranslationTable";
import { FlagReviewTab } from "@/components/FlagReviewTab";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/contexts/LanguageContext";
import { format } from "date-fns";
import { CivicSignal } from "@/components/CivicSignal";

const BID_STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/25 dark:text-amber-300",
  accepted: "bg-green-50 border-green-200 text-green-800 dark:bg-green-500/10 dark:border-green-500/25 dark:text-green-300",
  rejected: "bg-red-50 border-red-200 text-red-600 dark:bg-red-500/10 dark:border-red-500/25 dark:text-red-300",
};

const BID_STATUS_ICON: Record<string, React.ReactNode> = {
  pending: <Hourglass className="w-3.5 h-3.5" />,
  accepted: <CheckCircle2 className="w-3.5 h-3.5" />,
  rejected: <AlertCircle className="w-3.5 h-3.5" />,
};

function ContractorBidsSection() {
  const { data: myBids, isLoading } = useMyBids();

  if (isLoading) return null;
  if (!myBids || (myBids as any[]).length === 0) return null;

  return (
    <div>
      <h2 className="text-xl font-serif font-semibold mb-4 flex items-center gap-2">
        <Gavel className="w-5 h-5 text-primary" />
        My Submitted Bids
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {(myBids as any[]).map((bid: any) => (
          <div
            key={bid.id}
            className={`rounded-xl border p-4 space-y-3 ${BID_STATUS_STYLES[bid.status]}`}
            data-testid={`my-bid-card-${bid.id}`}
          >
            <div className="flex items-center justify-between">
              <Badge className={`text-[10px] font-bold flex items-center gap-1 border ${BID_STATUS_STYLES[bid.status]}`}>
                {BID_STATUS_ICON[bid.status]}
                {bid.status === "pending" ? "Under Review" :
                 bid.status === "accepted" ? "Bid Accepted!" : "Not Selected"}
              </Badge>
              <span className="text-[10px] font-mono text-muted-foreground">
                {format(new Date(bid.submittedAt), "MMM d, HH:mm")}
              </span>
            </div>

            <div>
              <p className="font-serif font-bold text-sm">{bid.report?.complaintType}</p>
              <p className="text-xs text-muted-foreground">{bid.report?.area}</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Your Bid</span>
                <span className="font-mono font-bold text-base">₹{bid.bidAmount.toLocaleString("en-IN")}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Timeline</span>
                <span className="font-mono font-bold">{bid.completionTime}</span>
              </div>
            </div>

            {bid.status === "accepted" && (
              <p className="text-xs font-semibold text-green-700">
                Your bid was selected! Check your active contracts below.
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data: userData, isLoading: isUserLoading } = useCurrentUser();
  const role = userData?.profile?.role;
  const { t } = useLanguage();

  const isAdmin = role === "admin";
  const isContractor = role === "contractor";
  const isCitizen = role === "citizen";

  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [activeTab, setActiveTab] = useState("reports");
  const [filters, setFilters] = useState({
    category: 'all', severity: 'all', status: 'all', dateSort: 'recent',
    budgetMin: 0, budgetMax: 1000000
  });

  const { data: allReports, isLoading: isAllLoading } = useReports({ enabled: isAdmin });
  const { data: myReports, isLoading: isMyLoading } = useMyReports({ enabled: isCitizen || isContractor });
  const { data: flagCounts } = useFlagCounts({ enabled: isAdmin && activeTab === "flags" });
  const { data: adminFlags } = useAdminFlags({ enabled: isAdmin && activeTab === "flags" });
  const pendingFlagCount = activeTab === "flags"
    ? (adminFlags ?? []).filter((r: any) => r.flag.status === "pending").length
    : 0;

  const isLoading = isAdmin ? isAllLoading : isMyLoading;

  // Contractor: show only their active/assigned work in the main report grid
  const baseReports = useMemo(() => {
    if (role === "admin") return allReports;
    if (role === "contractor") return myReports;
    return myReports;
  }, [role, allReports, myReports]);

  const categories = useMemo(() => Array.from(new Set((baseReports || []).map(r => r.complaintType))).sort(), [baseReports]);
  const statuses = useMemo(() => Array.from(new Set((baseReports || []).map(r => r.status))).sort(), [baseReports]);

  const filteredReports = useMemo(() => {
    if (!baseReports) return [];
    let filtered = baseReports.filter(report => {
      const matchCategory = filters.category === 'all' || report.complaintType === filters.category;
      const matchSeverity = filters.severity === 'all' ||
        (filters.severity === 'high' && report.severityScore > 70) ||
        (filters.severity === 'medium' && report.severityScore > 35 && report.severityScore <= 70) ||
        (filters.severity === 'low' && report.severityScore <= 35);
      const matchStatus = filters.status === 'all' || report.status === filters.status;
      const matchBudget = (report.budget || 0) >= filters.budgetMin && (report.budget || 0) <= filters.budgetMax;
      return matchCategory && matchSeverity && matchStatus && matchBudget;
    });
    if (filters.dateSort === 'recent') {
      filtered.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    } else {
      filtered.sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime());
    }
    return filtered;
  }, [baseReports, filters]);

  const reports = filteredReports;

  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-6 border-b border-border pb-8 lg:grid-cols-[1fr_280px]">
        <div>
          <div className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[.2em] text-accent"><MapPinned className="h-3.5 w-3.5" /> Nagpur / Civic network</div>
          <h1 className="text-4xl font-serif font-semibold tracking-tight text-foreground">
            {role === "admin" ? t("adminDashboard") :
             role === "contractor" ? t("contractorWorkspace") :
             t("myReports")}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
            {role === "admin" ? t("adminSubtitle") :
             role === "contractor" ? "Your active contracts and submitted bids" :
             t("citizenSubtitle")}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 lg:mt-7">
        {role === "citizen" && (
          <Link href="/create-report">
            <Button className="gap-2 shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all">
              <Plus className="w-4 h-4" />
              {t("newReport")}
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </Link>
        )}

        {role === "contractor" && (
          <Link href="/contracts">
            <Button className="gap-2 shadow-lg shadow-primary/20">
              <Gavel className="w-4 h-4" />
              Browse & Bid on Contracts
            </Button>
          </Link>
        )}
        </div>
      </div>

      <div className="relative hidden overflow-hidden border border-border bg-card/70 lg:block">
        <div className="absolute right-0 top-0 h-1 w-16 bg-accent" />
        <CivicSignal compact />
        <div className="absolute bottom-4 left-5"><p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider text-muted-foreground"><Sparkles className="h-3 w-3 text-accent" /> live civic signal</p><p className="mt-1 font-serif text-sm">Evidence is the new infrastructure.</p></div>
      </div>

      {role === "admin" && reports && (
        <div className="bg-card p-6 rounded-xl border shadow-sm">
          <h2 className="text-xl font-serif font-semibold mb-6">{t("analyticsOverview")}</h2>
          <AdminAnalytics reports={reports} />
        </div>
      )}

      {/* Contractor: Bids section */}
      {role === "contractor" && <ContractorBidsSection />}

      {role === "admin" ? (
        <Tabs value={activeTab} onValueChange={setActiveTab} defaultValue="reports">
          <TabsList className="mb-4">
            <TabsTrigger value="reports" data-testid="tab-reports">
              {t("reports")}
              {baseReports && (
                <Badge variant="secondary" className="ml-2 text-[10px] px-1.5 py-0.5">{baseReports.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="flags" data-testid="tab-flag-review">
              <Flag className="w-3.5 h-3.5 mr-1.5" />
              Flag Review
              {pendingFlagCount > 0 && (
                <Badge className="ml-2 text-[10px] px-1.5 py-0.5 bg-orange-500 text-white">{pendingFlagCount}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Reports tab */}
          <TabsContent value="reports">
            <div>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                <h2 className="text-xl font-serif font-semibold">{t("reports")}</h2>
                <Button
                  variant={showFilters ? "default" : "outline"}
                  onClick={() => setShowFilters(!showFilters)}
                  className="gap-2"
                  size="sm"
                >
                  <Filter className="w-4 h-4" />
                  {showFilters ? t("hideFilters") : t("showFilters")}
                </Button>
              </div>

              {showFilters && (
                <Card className="mb-6 border-primary/20 bg-primary/5">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-center">
                      <CardTitle className="text-base">{t("advancedFilters")}</CardTitle>
                      <Button variant="ghost" size="sm" onClick={() => {
                        setFilters({ category: 'all', severity: 'all', status: 'all', dateSort: 'recent', budgetMin: 0, budgetMax: 1000000 });
                        setShowFilters(false);
                      }}>
                        <X className="w-4 h-4 mr-1" /> {t("clearAll")}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">{t("category")}</label>
                        <Select value={filters.category} onValueChange={(v) => setFilters(f => ({ ...f, category: v }))}>
                          <SelectTrigger className="bg-background"><SelectValue placeholder={t("allCategories")} /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("allCategories")}</SelectItem>
                            {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">{t("severity")}</label>
                        <Select value={filters.severity} onValueChange={(v) => setFilters(f => ({ ...f, severity: v }))}>
                          <SelectTrigger className="bg-background"><SelectValue placeholder={t("allSeverity")} /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("allSeverity")}</SelectItem>
                            <SelectItem value="high">{t("high")} ({">"}70)</SelectItem>
                            <SelectItem value="medium">{t("medium")} (36-70)</SelectItem>
                            <SelectItem value="low">{t("low")} ({"≤"}35)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">{t("status")}</label>
                        <Select value={filters.status} onValueChange={(v) => setFilters(f => ({ ...f, status: v }))}>
                          <SelectTrigger className="bg-background"><SelectValue placeholder={t("allStatus")} /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("allStatus")}</SelectItem>
                            {statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">{t("sortByDate")}</label>
                        <Select value={filters.dateSort} onValueChange={(v) => setFilters(f => ({ ...f, dateSort: v }))}>
                          <SelectTrigger className="bg-background"><SelectValue placeholder={t("recentFirst")} /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="recent">{t("recentFirst")}</SelectItem>
                            <SelectItem value="old">{t("oldestFirst")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">{t("minBudget")}</label>
                        <input type="number" value={filters.budgetMin}
                          onChange={(e) => setFilters(f => ({ ...f, budgetMin: Number(e.target.value) }))}
                          placeholder="0" className="w-full px-3 py-2 border border-input rounded-md text-sm bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">{t("maxBudget")}</label>
                        <input type="number" value={filters.budgetMax}
                          onChange={(e) => setFilters(f => ({ ...f, budgetMax: Number(e.target.value) }))}
                          placeholder="1000000" className="w-full px-3 py-2 border border-input rounded-md text-sm bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-4">
                      {t("showing")} <span className="font-semibold">{reports?.length || 0}</span> {t("of")} <span className="font-semibold">{baseReports?.length || 0}</span> {t("reportsCount")}
                    </p>
                  </CardContent>
                </Card>
              )}

              {reports?.length === 0 ? (
                <div className="text-center py-12 bg-muted rounded-xl border-2 border-dashed">
                  <p className="text-muted-foreground">{t("noReportsFound")}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {reports?.map((report: Report) => (
                    <ReportCard
                      key={report.id}
                      report={report}
                      userRole={role}
                      onAssignClick={() => setSelectedReport(report)}
                      flagCount={(flagCounts as Record<string, number>)?.[report.id] || 0}
                    />
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Flag Review tab */}
          <TabsContent value="flags">
            <FlagReviewTab />
          </TabsContent>
        </Tabs>
      ) : (
        <div>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <h2 className="text-xl font-serif font-semibold">
              {role === "contractor" ? "My Active Contracts" : t("activeItems")}
            </h2>
          </div>

          {reports?.length === 0 ? (
            <div className="text-center py-12 bg-muted rounded-xl border-2 border-dashed">
              <p className="text-muted-foreground">
                {role === "contractor"
                  ? "No active contracts yet. Go to the marketplace to find and bid on available contracts."
                  : t("noReportsFound")}
              </p>
              {role === "citizen" && (
                <Link href="/create-report" className="text-primary font-medium hover:underline mt-2 inline-block">
                  {t("submitFirstReport")}
                </Link>
              )}
              {role === "contractor" && (
                <Link href="/contracts">
                  <Button variant="outline" className="mt-3 gap-2">
                    <Gavel className="w-4 h-4" /> Browse Contracts
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {reports?.map((report: Report) => (
                <ReportCard
                  key={report.id}
                  report={report}
                  userRole={role}
                  onAssignClick={() => setSelectedReport(report)}
                  flagCount={(flagCounts as Record<string, number>)?.[report.id] || 0}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <AssignContractorDialog
        report={selectedReport}
        open={!!selectedReport}
        onOpenChange={(open) => !open && setSelectedReport(null)}
      />
    </div>
  );
}
