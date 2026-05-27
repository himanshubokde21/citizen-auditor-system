import { useCorruptionStats } from "@/hooks/use-reports";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, ShieldAlert, Flag, AlertTriangle, Users, TrendingUp, CheckCircle2, XCircle, Gavel, DollarSign } from "lucide-react";
import { format } from "date-fns";
import { FLAG_CATEGORY_LABELS, type FlagCategory } from "@shared/schema";

const CATEGORY_COLORS: Record<string, string> = {
  budget_inflation: "bg-red-100 text-red-700",
  contractor_collusion: "bg-purple-100 text-purple-700",
  bribe_suspected: "bg-pink-100 text-pink-700",
  work_not_done: "bg-orange-100 text-orange-700",
  poor_quality: "bg-yellow-100 text-yellow-700",
  other: "bg-muted text-muted-foreground",
};

function TrustGauge({ score }: { score: number }) {
  const color = score >= 70 ? "text-green-600" : score >= 45 ? "text-amber-600" : "text-red-600";
  const bg = score >= 70 ? "bg-green-500" : score >= 45 ? "bg-amber-500" : "bg-red-500";
  const label = score >= 70 ? "High Trust" : score >= 45 ? "Moderate Trust" : "Low Trust";

  return (
    <div className="flex flex-col items-center gap-3">
      <div className={`text-6xl font-black font-mono ${color}`}>{score}</div>
      <div className="text-sm text-muted-foreground font-medium">/ 100</div>
      <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-1000 ${bg}`} style={{ width: `${score}%` }} />
      </div>
      <Badge className={`${score >= 70 ? "bg-green-100 text-green-700" : score >= 45 ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"} border-none font-bold text-sm px-4 py-1`}>
        {label}
      </Badge>
    </div>
  );
}

export default function AntiCorruption() {
  const { data: stats, isLoading } = useCorruptionStats();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-muted-foreground">
        <div className="text-center space-y-2">
          <ShieldAlert className="w-12 h-12 mx-auto text-orange-400" />
          <p>This section is restricted to administrators.</p>
        </div>
      </div>
    );
  }

  const { flaggedReports, singleBidContracts, directAssignments, contractorConcentration, trustScore } = stats as any;

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-3xl font-serif font-bold text-foreground flex items-center gap-3">
          <ShieldAlert className="w-8 h-8 text-orange-600" />
          Anti-Corruption Monitor
        </h1>
        <p className="text-muted-foreground mt-1">
          Real-time transparency watchdog — every flag, anomaly, and risk pattern is immutably recorded on the blockchain.
        </p>
      </div>

      {/* ── Trust Score ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1 border-2 border-primary/20 shadow-sm">
          <CardHeader className="border-b bg-primary/5 pb-3">
            <CardTitle className="text-base font-serif flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" /> System Trust Score
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 pb-8">
            <TrustGauge score={trustScore} />
            <div className="mt-6 space-y-2 text-xs text-muted-foreground">
              <div className="flex justify-between"><span>Resolution Rate</span><span className="font-semibold">(40 pts)</span></div>
              <div className="flex justify-between"><span>Citizen Flag Rate</span><span className="font-semibold">(30 pts)</span></div>
              <div className="flex justify-between"><span>Bid Competition</span><span className="font-semibold">(30 pts)</span></div>
            </div>
          </CardContent>
        </Card>

        <div className="md:col-span-2 grid grid-cols-2 gap-4">
          <Card className="border-t-4 border-t-red-500">
            <CardContent className="pt-5">
              <div className="text-3xl font-black text-red-600">{flaggedReports?.length || 0}</div>
              <div className="text-sm font-semibold mt-1">Flagged Reports</div>
              <div className="text-xs text-muted-foreground mt-0.5">Citizens raised concerns</div>
            </CardContent>
          </Card>
          <Card className="border-t-4 border-t-amber-500">
            <CardContent className="pt-5">
              <div className="text-3xl font-black text-amber-600">{singleBidContracts?.length || 0}</div>
              <div className="text-sm font-semibold mt-1">Single-Bid Contracts</div>
              <div className="text-xs text-muted-foreground mt-0.5">No competition, risk of collusion</div>
            </CardContent>
          </Card>
          <Card className="border-t-4 border-t-purple-500">
            <CardContent className="pt-5">
              <div className="text-3xl font-black text-purple-600">{directAssignments?.length || 0}</div>
              <div className="text-sm font-semibold mt-1">Direct Assignments</div>
              <div className="text-xs text-muted-foreground mt-0.5">Skipped open marketplace</div>
            </CardContent>
          </Card>
          <Card className="border-t-4 border-t-blue-500">
            <CardContent className="pt-5">
              <div className="text-3xl font-black text-blue-600">{contractorConcentration?.length || 0}</div>
              <div className="text-sm font-semibold mt-1">Tracked Contractors</div>
              <div className="text-xs text-muted-foreground mt-0.5">Activity frequency monitored</div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Flagged Reports ──────────────────────────────────────── */}
      <div>
        <h2 className="text-xl font-serif font-semibold mb-4 flex items-center gap-2">
          <Flag className="w-5 h-5 text-orange-600" />
          Citizen-Flagged Reports
          {flaggedReports?.length > 0 && (
            <Badge className="bg-orange-100 text-orange-700 border-none font-bold ml-1">
              {flaggedReports.length}
            </Badge>
          )}
        </h2>
        {flaggedReports?.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex items-center justify-center py-10 gap-3 text-muted-foreground">
              <CheckCircle2 className="w-6 h-6 text-green-500" />
              No reports flagged by citizens yet. Good sign!
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {flaggedReports.map((item: any) => (
              <Card key={item.report.id} className="border-l-4 border-l-orange-400 shadow-sm">
                <CardContent className="py-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-serif font-bold text-base">{item.report.complaintType}</span>
                        <Badge className={`${CATEGORY_COLORS[item.topCategory] || CATEGORY_COLORS.other} border-none text-xs font-bold`}>
                          {FLAG_CATEGORY_LABELS[item.topCategory as FlagCategory] || item.topCategory}
                        </Badge>
                        <span className="text-xs text-muted-foreground">ID #{item.report.id}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{item.report.area} · {item.report.status}</p>
                      {item.report.budget && (
                        <p className="text-xs font-mono text-primary">Budget: ₹{item.report.budget.toLocaleString("en-IN")}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-center">
                        <div className="text-2xl font-black text-orange-600">{item.flagCount}</div>
                        <div className="text-[10px] text-muted-foreground font-bold uppercase">Flags</div>
                      </div>
                      <div className={`w-2 h-14 rounded-full ${item.flagCount >= 3 ? "bg-red-500" : item.flagCount >= 2 ? "bg-orange-500" : "bg-amber-400"}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* ── Single-Bid Contracts ─────────────────────────────────── */}
      <div>
        <h2 className="text-xl font-serif font-semibold mb-1 flex items-center gap-2">
          <Gavel className="w-5 h-5 text-amber-600" />
          Single-Bid Contracts
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          These contracts had only one bid before a contractor was selected — this removes competitive pricing and is a common corruption risk.
        </p>
        {singleBidContracts?.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex items-center justify-center py-10 gap-3 text-muted-foreground">
              <CheckCircle2 className="w-6 h-6 text-green-500" />
              No single-bid contracts found.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {singleBidContracts.map((item: any) => (
              <Card key={item.report.id} className="border-l-4 border-l-amber-400">
                <CardContent className="py-4 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-amber-100 text-amber-700 border-none text-xs font-bold">Single Bid</Badge>
                    <span className="text-xs text-muted-foreground">ID #{item.report.id}</span>
                  </div>
                  <p className="font-serif font-bold text-sm">{item.report.complaintType}</p>
                  <p className="text-xs text-muted-foreground">{item.report.area}</p>
                  {item.report.budget && (
                    <p className="text-xs font-mono text-primary font-semibold">₹{item.report.budget.toLocaleString("en-IN")}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* ── Direct Assignments ───────────────────────────────────── */}
      <div>
        <h2 className="text-xl font-serif font-semibold mb-1 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-purple-600" />
          Direct Contractor Assignments
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          These contracts were assigned directly without going to the open bidding marketplace — a major corruption risk.
        </p>
        {directAssignments?.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex items-center justify-center py-10 gap-3 text-muted-foreground">
              <CheckCircle2 className="w-6 h-6 text-green-500" />
              All contractors were selected through open bids.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {directAssignments.map((item: any) => (
              <Card key={item.report.id} className="border-l-4 border-l-purple-400">
                <CardContent className="py-4 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-purple-100 text-purple-700 border-none text-xs font-bold">No Bids</Badge>
                    <span className="text-xs text-muted-foreground">ID #{item.report.id}</span>
                  </div>
                  <p className="font-serif font-bold text-sm">{item.report.complaintType}</p>
                  <p className="text-xs text-muted-foreground">{item.report.area} · {item.report.status}</p>
                  {item.report.budget && (
                    <p className="text-xs font-mono text-primary font-semibold">₹{item.report.budget.toLocaleString("en-IN")}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* ── Contractor Concentration ─────────────────────────────── */}
      <div>
        <h2 className="text-xl font-serif font-semibold mb-1 flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-600" />
          Contractor Concentration
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          High frequency of contracts to one contractor can indicate collusion or favouritism.
        </p>
        {contractorConcentration?.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex items-center justify-center py-10 gap-3 text-muted-foreground">
              No contractor assignments yet.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {contractorConcentration.map((item: any, i: number) => {
              const maxCount = contractorConcentration[0]?.count || 1;
              const pct = Math.round((item.count / maxCount) * 100);
              const isHighConcentration = item.count >= 3;
              return (
                <div key={item.contractorId} className={`flex items-center gap-4 p-4 rounded-lg border ${isHighConcentration ? "bg-red-50/50 border-red-200" : "bg-card border-border"}`}>
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-sm shrink-0">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-sm truncate">{item.contractorName}</span>
                      {isHighConcentration && (
                        <Badge className="bg-red-100 text-red-700 border-none text-[10px] font-bold shrink-0">High Concentration</Badge>
                      )}
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isHighConcentration ? "bg-red-500" : "bg-blue-400"} transition-all duration-700`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={`text-xl font-black ${isHighConcentration ? "text-red-600" : "text-foreground"}`}>{item.count}</div>
                    <div className="text-[10px] text-muted-foreground">contracts</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Blockchain integrity note ─────────────────────────────── */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="py-4 flex items-center gap-3 text-sm text-primary">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>
            All flags, bids, and assignments are permanently recorded on the immutable SHA-256 blockchain. 
            No one — including administrators — can delete or alter this evidence.
          </span>
        </CardContent>
      </Card>
    </div>
  );
}
