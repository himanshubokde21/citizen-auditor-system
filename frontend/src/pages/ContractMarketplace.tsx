import { useAvailableContracts, useSubmitBid, useMyBids } from "@/hooks/use-reports";
import { useCurrentUser } from "@/hooks/use-user-profile";
import { Loader2, Briefcase, MapPin, IndianRupee, Clock, CheckCircle2, Hourglass, Gavel, AlertCircle } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/contexts/LanguageContext";
import { Report } from "@shared/schema";
import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { format } from "date-fns";

type BidFormData = {
  bidAmount: string;
  completionTime: string;
  notes: string;
};

function BidDialog({
  contract,
  open,
  onOpenChange,
  existingBid,
}: {
  contract: Report;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  existingBid?: any;
}) {
  const { mutate: submitBid, isPending } = useSubmitBid();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<BidFormData>();

  const onSubmit = (data: BidFormData) => {
    submitBid(
      {
        reportId: contract.id,
        bidAmount: Number(data.bidAmount),
        completionTime: data.completionTime,
        notes: data.notes || undefined,
      },
      { onSuccess: () => { reset(); onOpenChange(false); } }
    );
  };

  if (existingBid) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gavel className="w-5 h-5 text-primary" /> Your Bid
            </DialogTitle>
            <DialogDescription>{contract.complaintType} · {contract.area}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className={`rounded-xl p-4 border-2 ${
              existingBid.status === "accepted" ? "border-green-300 bg-green-50" :
              existingBid.status === "rejected" ? "border-red-200 bg-red-50" :
              "border-amber-200 bg-amber-50"
            }`}>
              <div className="flex items-center gap-2 mb-3">
                {existingBid.status === "accepted" && <CheckCircle2 className="w-5 h-5 text-green-600" />}
                {existingBid.status === "rejected" && <AlertCircle className="w-5 h-5 text-red-500" />}
                {existingBid.status === "pending" && <Hourglass className="w-5 h-5 text-amber-600" />}
                <span className={`font-bold text-sm capitalize ${
                  existingBid.status === "accepted" ? "text-green-700" :
                  existingBid.status === "rejected" ? "text-red-700" :
                  "text-amber-700"
                }`}>
                  {existingBid.status === "accepted" ? "Bid Accepted — You have been assigned!" :
                   existingBid.status === "rejected" ? "Bid Not Selected" :
                   "Bid Under Review"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Your Bid</span>
                  <p className="font-mono font-bold text-primary text-lg">₹{existingBid.bidAmount.toLocaleString("en-IN")}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Timeline</span>
                  <p className="font-mono font-bold">{existingBid.completionTime}</p>
                </div>
              </div>
              {existingBid.notes && (
                <p className="text-xs text-foreground/70 mt-3 italic">"{existingBid.notes}"</p>
              )}
              <p className="text-[10px] text-muted-foreground/50 font-mono mt-3">
                Submitted {format(new Date(existingBid.submittedAt), "MMM d, HH:mm")}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-serif">
            <Gavel className="w-5 h-5 text-primary" /> Submit a Bid
          </DialogTitle>
          <DialogDescription>
            {contract.complaintType} · {contract.area}
            <br />
            Admin budget: <span className="font-mono font-bold text-primary">₹{contract.budget?.toLocaleString("en-IN")}</span>
            {contract.duration && <> · Target: <span className="font-mono">{contract.duration}</span></>}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Your Bid Amount (₹) <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
              <Input
                type="number"
                className="pl-7 font-mono"
                placeholder={contract.budget ? String(contract.budget) : "5000"}
                {...register("bidAmount", { required: "Bid amount is required", min: { value: 1, message: "Must be positive" } })}
                data-testid="input-bid-amount"
              />
            </div>
            {errors.bidAmount && <p className="text-xs text-red-500">{errors.bidAmount.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Completion Timeline <span className="text-red-500">*</span>
            </Label>
            <Input
              placeholder="e.g. 2 weeks, 10 days"
              className="font-mono"
              {...register("completionTime", { required: "Completion time is required" })}
              data-testid="input-completion-time"
            />
            {errors.completionTime && <p className="text-xs text-red-500">{errors.completionTime.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Notes / Proposal (optional)
            </Label>
            <Textarea
              placeholder="Describe your approach, experience, or any relevant details..."
              rows={3}
              className="resize-none text-sm"
              {...register("notes")}
              data-testid="input-bid-notes"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending} className="font-bold px-6" data-testid="button-submit-bid">
              {isPending ? <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Submitting...</> : <><Gavel className="w-4 h-4 mr-1.5" /> Submit Bid</>}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function ContractMarketplace() {
  const { t } = useLanguage();
  const { data: userData, isLoading: isUserLoading } = useCurrentUser();
  const isContractor = userData?.profile?.role === "contractor";
  const { data: contracts, isLoading } = useAvailableContracts({ enabled: isContractor });
  const { data: myBids } = useMyBids({ enabled: isContractor });
  const [selectedContract, setSelectedContract] = useState<Report | null>(null);

  // Build a lookup of reportId → my bid
  const myBidsByReportId = useMemo(() => {
    const map: Record<string, any> = {};
    if (myBids) {
      for (const b of myBids as any[]) {
        map[b.reportId] = b;
      }
    }
    return map;
  }, [myBids]);

  if (isUserLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isContractor) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
        Contract marketplace data is available after signing in as a contractor.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold text-foreground">{t("civicContractMarketplace")}</h1>
        <p className="text-muted-foreground mt-1">
          Browse open contracts and submit competitive bids. The admin reviews all bids before selecting a contractor.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {contracts?.length === 0 ? (
          <div className="col-span-full text-center py-16 bg-muted rounded-xl border-2 border-dashed">
            <Briefcase className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground font-medium">{t("noOpenContracts")}</p>
            <p className="text-xs text-muted-foreground/60 mt-1">New contracts appear here once admin allocates a budget</p>
          </div>
        ) : (
          contracts?.map((contract) => {
            const myBid = myBidsByReportId[contract.id];
            return (
              <Card
                key={contract.id}
                className="hover:shadow-lg transition-all group border-l-4 border-l-primary/20 hover:border-l-primary flex flex-col"
                data-testid={`card-contract-${contract.id}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <Badge
                      variant="secondary"
                      className={`w-fit text-[11px] font-bold ${
                        myBid?.status === "accepted" ? "bg-green-100 text-green-700" :
                        myBid?.status === "rejected" ? "bg-red-100 text-red-700" :
                        myBid?.status === "pending" ? "bg-amber-100 text-amber-700" :
                        "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {myBid?.status === "accepted" ? "✓ Your Bid Won" :
                       myBid?.status === "rejected" ? "Bid Not Selected" :
                       myBid?.status === "pending" ? "Your Bid Pending" :
                       "Open for Bids"}
                    </Badge>
                  </div>
                  <h3 className="font-serif font-bold text-lg group-hover:text-primary transition-colors">{contract.complaintType}</h3>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="w-3 h-3" />
                    {contract.area}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 text-sm flex-1">
                  <p className="line-clamp-2 text-foreground/70 italic">
                    "{contract.descriptionTranslated || contract.description}"
                  </p>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="bg-green-50 p-2.5 rounded-lg border border-green-100">
                      <span className="text-xs text-green-700 flex items-center gap-1 font-semibold">
                        <IndianRupee className="w-3 h-3" /> Admin Budget
                      </span>
                      <span className="font-mono font-bold block mt-1 text-green-800">
                        ₹{contract.budget?.toLocaleString("en-IN") || "TBD"}
                      </span>
                    </div>
                    <div className="bg-blue-50 p-2.5 rounded-lg border border-blue-100">
                      <span className="text-xs text-blue-700 flex items-center gap-1 font-semibold">
                        <Clock className="w-3 h-3" /> Target Duration
                      </span>
                      <span className="font-mono font-bold block mt-1 text-blue-800">
                        {contract.duration || "Flexible"}
                      </span>
                    </div>
                  </div>

                  {contract.requiredSkills && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                        Required Skills
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {contract.requiredSkills.split(',').map(skill => (
                          <span key={skill} className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground border">
                            {skill.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {myBid && (
                    <div className={`rounded-lg p-2.5 text-xs font-semibold border ${
                      myBid.status === "accepted" ? "bg-green-50 border-green-200 text-green-700" :
                      myBid.status === "rejected" ? "bg-red-50 border-red-200 text-red-700" :
                      "bg-amber-50 border-amber-200 text-amber-700"
                    }`}>
                      Your bid: ₹{myBid.bidAmount.toLocaleString("en-IN")} · {myBid.completionTime}
                    </div>
                  )}
                </CardContent>

                <CardFooter>
                  <Button
                    className={`w-full gap-2 font-bold ${
                      myBid?.status === "accepted" ? "bg-green-600 hover:bg-green-700" :
                      myBid?.status === "rejected" ? "bg-gray-400 hover:bg-gray-500" :
                      ""
                    }`}
                    variant={myBid && myBid.status !== "accepted" ? "outline" : "default"}
                    onClick={() => setSelectedContract(contract)}
                    data-testid={`button-bid-${contract.id}`}
                  >
                    {myBid?.status === "accepted" ? (
                      <><CheckCircle2 className="w-4 h-4" /> View Accepted Bid</>
                    ) : myBid?.status === "pending" ? (
                      <><Hourglass className="w-4 h-4" /> View My Bid</>
                    ) : myBid?.status === "rejected" ? (
                      <><AlertCircle className="w-4 h-4" /> Bid Not Selected</>
                    ) : (
                      <><Gavel className="w-4 h-4" /> Submit Bid</>
                    )}
                  </Button>
                </CardFooter>
              </Card>
            );
          })
        )}
      </div>

      {selectedContract && (
        <BidDialog
          contract={selectedContract}
          open={!!selectedContract}
          onOpenChange={(v) => !v && setSelectedContract(null)}
          existingBid={myBidsByReportId[selectedContract.id]}
        />
      )}
    </div>
  );
}
