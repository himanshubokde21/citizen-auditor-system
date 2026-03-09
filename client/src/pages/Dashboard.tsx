import { useCurrentUser } from "@/hooks/use-user-profile";
import { useReports, useMyReports } from "@/hooks/use-reports";
import { ReportCard } from "@/components/ReportCard";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Plus, Loader2, Filter, X } from "lucide-react";
import { AssignContractorDialog } from "@/components/AssignContractorDialog";
import { useState, useMemo } from "react";
import { Report } from "@shared/schema";
import { AdminAnalytics } from "@/components/AdminAnalytics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Dashboard() {
  const { data: userData, isLoading: isUserLoading } = useCurrentUser();
  const role = userData?.profile?.role;

  // Fetch different data based on role
  const { data: allReports, isLoading: isAllLoading } = useReports();
  const { data: myReports, isLoading: isMyLoading } = useMyReports();

  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    category: 'all',
    severity: 'all',
    status: 'all',
    dateSort: 'recent',
    budgetMin: 0,
    budgetMax: 1000000
  });

  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const isLoading = role === "admin" ? isAllLoading : isMyLoading;
  const baseReports = role === "admin" ? allReports : (role === "contractor" ? allReports?.filter(r => (r.status === "Admin Verified" && !r.contractorId) || r.contractorId === userData?.user?.id) : myReports);

  // Extract unique options from reports
  const categories = useMemo(() => {
    if (!baseReports) return [];
    const unique = Array.from(new Set(baseReports.map(r => r.complaintType)));
    return unique.sort();
  }, [baseReports]);

  const statuses = useMemo(() => {
    if (!baseReports) return [];
    const unique = Array.from(new Set(baseReports.map(r => r.status)));
    return unique.sort();
  }, [baseReports]);

  // Apply filters and sorting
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

    // Sort by date
    if (filters.dateSort === 'recent') {
      filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } else {
      filtered.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    }

    return filtered;
  }, [baseReports, filters]);

  const reports = filteredReports;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-gray-900">
            {role === "admin" ? "Admin Dashboard" : 
             role === "contractor" ? "Contractor Workspace" : 
             "My Reports"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {role === "admin" ? "Overview of all civic issues and performance" : 
             role === "contractor" ? "Manage your active contracts" : 
             "Track the status of your submitted complaints"}
          </p>
        </div>
        
        {role === "citizen" && (
          <Link href="/create-report">
            <Button className="gap-2 shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all">
              <Plus className="w-4 h-4" />
              New Report
            </Button>
          </Link>
        )}
        
        {role === "contractor" && (
           <Link href="/contracts">
             <Button variant="outline" className="gap-2">
               Browse Open Contracts
             </Button>
           </Link>
        )}
      </div>

      {role === "admin" && reports && (
        <div className="bg-white p-6 rounded-xl border shadow-sm">
          <h2 className="text-xl font-serif font-semibold mb-6">Analytics Overview</h2>
          <AdminAnalytics reports={reports} />
        </div>
      )}

      <div>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <h2 className="text-xl font-serif font-semibold">
            {role === "admin" ? "Reports" : "Active Items"}
          </h2>
          
          {role === "admin" && (
            <Button
              variant={showFilters ? "default" : "outline"}
              onClick={() => setShowFilters(!showFilters)}
              className="gap-2"
              size="sm"
            >
              <Filter className="w-4 h-4" />
              {showFilters ? "Hide Filters" : "Show Filters"}
            </Button>
          )}
        </div>

        {role === "admin" && showFilters && (
          <Card className="mb-6 border-primary/20 bg-primary/5">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-center">
                <CardTitle className="text-base">Advanced Filters</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setFilters({
                      category: 'all',
                      severity: 'all',
                      status: 'all',
                      dateSort: 'recent',
                      budgetMin: 0,
                      budgetMax: 1000000
                    });
                    setShowFilters(false);
                  }}
                >
                  <X className="w-4 h-4 mr-1" />
                  Clear All
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Category</label>
                  <Select value={filters.category} onValueChange={(v) => setFilters(f => ({ ...f, category: v }))}>
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      {categories.map(cat => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Severity</label>
                  <Select value={filters.severity} onValueChange={(v) => setFilters(f => ({ ...f, severity: v }))}>
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="All Severity" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Severity</SelectItem>
                      <SelectItem value="high">High ({">"}70)</SelectItem>
                      <SelectItem value="medium">Medium (36-70)</SelectItem>
                      <SelectItem value="low">Low ({"≤"}35)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Status</label>
                  <Select value={filters.status} onValueChange={(v) => setFilters(f => ({ ...f, status: v }))}>
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      {statuses.map(status => (
                        <SelectItem key={status} value={status}>{status}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Sort by Date</label>
                  <Select value={filters.dateSort} onValueChange={(v) => setFilters(f => ({ ...f, dateSort: v }))}>
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="Recent" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recent">Recent First</SelectItem>
                      <SelectItem value="old">Oldest First</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Min Budget ($)</label>
                  <input
                    type="number"
                    value={filters.budgetMin}
                    onChange={(e) => setFilters(f => ({ ...f, budgetMin: Number(e.target.value) }))}
                    placeholder="0"
                    className="w-full px-3 py-2 border border-gray-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Max Budget ($)</label>
                  <input
                    type="number"
                    value={filters.budgetMax}
                    onChange={(e) => setFilters(f => ({ ...f, budgetMax: Number(e.target.value) }))}
                    placeholder="1000000"
                    className="w-full px-3 py-2 border border-gray-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-4">
                Showing <span className="font-semibold">{reports?.length || 0}</span> of <span className="font-semibold">{baseReports?.length || 0}</span> reports
              </p>
            </CardContent>
          </Card>
        )}
        
        {reports?.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed">
            <p className="text-muted-foreground">No reports found.</p>
            {role === "citizen" && (
              <Link href="/create-report" className="text-primary font-medium hover:underline mt-2 inline-block">
                Submit your first report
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
              />
            ))}
          </div>
        )}
      </div>

      <AssignContractorDialog 
        report={selectedReport} 
        open={!!selectedReport} 
        onOpenChange={(open) => !open && setSelectedReport(null)} 
      />
    </div>
  );
}
