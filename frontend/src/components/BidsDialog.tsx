import { useReportBids, useAcceptBid } from "@/hooks/use-reports";
import { Report } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Gavel, Clock, CheckCircle2, User, IndianRupee, Loader2, XCircle } from "lucide-react";
import { format } from "date-fns";

interface BidsDialogProps {
  report: Report;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface BidWithContractor {
  id: string;
  reportId: string;
  contractorId: string;
  bidAmount: number;
  completionTime: string;
  status: "pending" | "accepted" | "rejected";
  contractorName: string;
  contractorEmail?: string;
  notes?: string;
  statement?: string;
  submittedAt?: string;
  timestamp?: string;
}

const BID_STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/50",
  accepted: "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/50",
  rejected: "bg-red-100 text-red-800 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/50",
};

const BID_STATUS_ICON: Record<string, React.ReactNode> = {
  pending: <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />,
  accepted: <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />,
  rejected: <XCircle className="w-3 h-3 text-red-600 dark:text-red-400" />,
};

export function BidsDialog({ report, open, onOpenChange }: BidsDialogProps) {
  const { data: bids, isLoading } = useReportBids(open ? report.id : null);
  const { mutate: acceptBid, isPending: isAccepting, variables: acceptingVars } = useAcceptBid();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-serif">
            <Gavel className="w-5 h-5 text-primary" />
            Contractor Bids ({report.complaintType})
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            {report.area} · Budget: ₹{report.budget ? (typeof report.budget === "number" ? report.budget : Number(report.budget)).toLocaleString("en-IN") : "N/A"}
          </p>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          )}

          {!isLoading && (!bids || (bids as BidWithContractor[]).length === 0) && (
            <div className="text-center py-12 bg-muted/40 rounded-xl border-2 border-dashed border-border">
              <Gavel className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-muted-foreground font-medium">No bids submitted yet</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Contractors will see this in the marketplace</p>
            </div>
          )}

          {!isLoading && (bids as BidWithContractor[] | undefined)?.map((bid) => {
            const isThisAccepting = isAccepting && acceptingVars?.bidId === bid.id;
            const contractorStatement = bid.statement || bid.notes;
            const dateValue = bid.submittedAt || bid.timestamp;
            let formattedDate = "";
            if (dateValue) {
              const d = new Date(dateValue);
              if (!isNaN(d.getTime())) {
                formattedDate = format(d, "MMM d, HH:mm");
              }
            }
            const bidAmt = typeof bid.bidAmount === "number" ? bid.bidAmount : Number(bid.bidAmount || 0);
            const reportBudget = typeof report.budget === "number" ? report.budget : Number(report.budget || 0);

            return (
              <div
                key={bid.id}
                className={`rounded-xl border p-4 transition-all ${
                  bid.status === "accepted"
                    ? "border-emerald-300 bg-emerald-50/60 dark:border-emerald-500/40 dark:bg-emerald-950/40 ring-1 ring-emerald-200 dark:ring-emerald-800"
                    : bid.status === "rejected"
                    ? "border-border bg-muted/40 opacity-60"
                    : "border-border bg-card hover:border-primary/50 hover:shadow-sm"
                }`}
                data-testid={`bid-card-${bid.id}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    {/* Contractor info */}
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm leading-none text-foreground">{bid.contractorName}</p>
                        {bid.contractorEmail && (
                          <p className="text-[11px] text-muted-foreground mt-0.5">{bid.contractorEmail}</p>
                        )}
                      </div>
                      <Badge className={`ml-auto text-[10px] font-bold border flex items-center gap-1 ${BID_STATUS_STYLES[bid.status]}`}>
                        {BID_STATUS_ICON[bid.status]}
                        {bid.status.toUpperCase()}
                      </Badge>
                    </div>

                    {/* Bid details */}
                    <div className="grid grid-cols-2 gap-2 mt-1">
                      <div className="bg-primary/5 rounded-lg p-2 border border-primary/10">
                        <span className="text-[10px] text-primary/70 font-bold uppercase tracking-wider flex items-center gap-1">
                          <IndianRupee className="w-3 h-3" /> Bid Amount
                        </span>
                        <span className="font-mono font-bold text-primary text-base block mt-0.5">
                          ₹{bidAmt.toLocaleString("en-IN")}
                        </span>
                        {reportBudget > 0 && bidAmt <= reportBudget && (
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                            {Math.round(((reportBudget - bidAmt) / reportBudget) * 100)}% under budget
                          </span>
                        )}
                      </div>
                      <div className="bg-blue-50 dark:bg-blue-950/40 rounded-lg p-2 border border-blue-100 dark:border-blue-800/40">
                        <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Completion Time
                        </span>
                        <span className="font-mono font-bold text-blue-700 dark:text-blue-300 text-sm block mt-0.5">
                          {bid.completionTime}
                        </span>
                      </div>
                    </div>

                    {contractorStatement && (
                      <p className="text-xs text-foreground/80 bg-muted/60 p-2 rounded border border-border italic leading-relaxed">
                        "{contractorStatement}"
                      </p>
                    )}

                    {formattedDate && (
                      <p className="text-[10px] text-muted-foreground/60 font-mono">
                        Submitted {formattedDate}
                      </p>
                    )}
                  </div>
                </div>

                {/* Admin action button */}
                {bid.status === "pending" && report.status === "Budget Allocated" && (
                  <div className="mt-3 pt-3 border-t border-border flex justify-end">
                    <Button
                      size="sm"
                      onClick={() => acceptBid({ bidId: bid.id })}
                      disabled={isAccepting}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1.5 shadow-sm"
                      data-testid={`accept-bid-btn-${bid.id}`}
                    >
                      {isThisAccepting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      Accept Bid & Assign
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
