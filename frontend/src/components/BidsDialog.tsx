import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Report, BidWithContractor } from "@shared/schema";
import { useReportBids, useAcceptBid } from "@/hooks/use-reports";
import { Loader2, Gavel, User, IndianRupee, Clock, CheckCircle2, XCircle, Hourglass } from "lucide-react";
import { format } from "date-fns";

const BID_STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  accepted: "bg-green-50 text-green-700 border-green-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
};

const BID_STATUS_ICON: Record<string, React.ReactNode> = {
  pending: <Hourglass className="w-3 h-3" />,
  accepted: <CheckCircle2 className="w-3 h-3" />,
  rejected: <XCircle className="w-3 h-3" />,
};

export function BidsDialog({
  report,
  open,
  onOpenChange,
}: {
  report: Report | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { data: bids, isLoading } = useReportBids(open && report ? report.id : null);
  const { mutate: acceptBid, isPending: isAccepting, variables: acceptingVars } = useAcceptBid();

  if (!report) return null;

  const pendingBids = (bids as BidWithContractor[] | undefined)?.filter(b => b.status === "pending") ?? [];
  const isContractorSelected = report.status === "Contractor Selected";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-serif text-xl">
            <Gavel className="w-5 h-5 text-primary" />
            Contractor Bids — {report.complaintType}
          </DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground/70">{report.area}</span>
            {" · "}
            Budget: <span className="font-mono font-bold text-primary">₹{report.budget?.toLocaleString("en-IN")}</span>
            {" · "}
            <span className="text-muted-foreground">{isContractorSelected ? "Contractor already selected" : `${pendingBids.length} pending bid${pendingBids.length !== 1 ? "s" : ""}`}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {isLoading && (
            <div className="flex items-center justify-center py-10 gap-3 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span className="text-sm">Loading bids from ledger...</span>
            </div>
          )}

          {!isLoading && (!bids || (bids as BidWithContractor[]).length === 0) && (
            <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed">
              <Gavel className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-muted-foreground font-medium">No bids submitted yet</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Contractors will see this in the marketplace</p>
            </div>
          )}

          {!isLoading && (bids as BidWithContractor[] | undefined)?.map((bid) => {
            const isThisAccepting = isAccepting && acceptingVars?.bidId === bid.id;
            return (
              <div
                key={bid.id}
                className={`rounded-xl border p-4 transition-all ${
                  bid.status === "accepted"
                    ? "border-green-300 bg-green-50/60 ring-1 ring-green-200"
                    : bid.status === "rejected"
                    ? "border-gray-200 bg-gray-50/40 opacity-60"
                    : "border-primary/20 bg-white hover:border-primary/40 hover:shadow-sm"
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
                        <p className="font-semibold text-sm leading-none">{bid.contractorName}</p>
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
                        <span className="text-[10px] text-primary/60 font-bold uppercase tracking-wider flex items-center gap-1">
                          <IndianRupee className="w-3 h-3" /> Bid Amount
                        </span>
                        <span className="font-mono font-bold text-primary text-base block mt-0.5">
                          ₹{bid.bidAmount.toLocaleString("en-IN")}
                        </span>
                        {report.budget && bid.bidAmount <= report.budget && (
                          <span className="text-[10px] text-green-600 font-semibold">
                            {Math.round(((report.budget - bid.bidAmount) / report.budget) * 100)}% under budget
                          </span>
                        )}
                      </div>
                      <div className="bg-blue-50 rounded-lg p-2 border border-blue-100">
                        <span className="text-[10px] text-blue-600/70 font-bold uppercase tracking-wider flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Completion Time
                        </span>
                        <span className="font-mono font-bold text-blue-700 text-sm block mt-0.5">
                          {bid.completionTime}
                        </span>
                      </div>
                    </div>

                    {bid.notes && (
                      <p className="text-xs text-foreground/70 bg-gray-50 p-2 rounded border border-gray-100 italic leading-relaxed">
                        "{bid.notes}"
                      </p>
                    )}

                    <p className="text-[10px] text-muted-foreground/50 font-mono">
                      Submitted {format(new Date(bid.timestamp), "MMM d, HH:mm")}
                    </p>
                  </div>
                </div>

                {/* Accept button */}
                {bid.status === "pending" && !isContractorSelected && (
                  <Button
                    size="sm"
                    className="w-full mt-3 font-bold shadow-sm"
                    onClick={() => acceptBid({ bidId: bid.id })}
                    disabled={isAccepting}
                    data-testid={`button-accept-bid-${bid.id}`}
                  >
                    {isThisAccepting ? (
                      <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Assigning Contractor...</>
                    ) : (
                      <><CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Accept This Bid</>
                    )}
                  </Button>
                )}

                {bid.status === "accepted" && (
                  <div className="flex items-center gap-2 mt-3 bg-green-100 text-green-800 text-xs font-bold px-3 py-2 rounded-lg">
                    <CheckCircle2 className="w-4 h-4" />
                    Accepted — Contractor assigned to this project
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
