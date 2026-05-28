import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Report } from "@shared/schema";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, Cpu, IndianRupee, AlertTriangle, CheckCircle2,
  Hammer, Package, ChevronDown, ChevronUp, Info
} from "lucide-react";
import { CostEstimationPanel } from "./CostEstimationPanel";

type EstimateData = {
  estimatedCost: number;
  materialCost: number;
  laborCost: number;
  components: { name: string; quantity: string; unitCost: number; totalCost: number }[];
  assumptions: string;
};

function fmt(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

function InflationBadge({ pct }: { pct: number }) {
  const isHigh = pct > 10;
  return (
    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold border ${
      isHigh
        ? "bg-red-50 border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/25 dark:text-red-400"
        : "bg-green-50 border-green-200 text-green-700 dark:bg-green-500/10 dark:border-green-500/25 dark:text-green-400"
    }`}>
      {isHigh ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
      {pct > 0 ? "+" : ""}{pct.toFixed(1)}% — {isHigh ? "Under Investigation" : "Normal"}
    </div>
  );
}

export function AssignContractorDialog({
  report,
  open,
  onOpenChange,
}: {
  report: Report | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showComponents, setShowComponents] = useState(false);

  const { register, handleSubmit, reset, watch } = useForm<{
    finalBudget: string;
    duration: string;
    requiredSkills: string;
  }>();

  const finalBudgetVal = Number(watch("finalBudget") || 0);

  const { data: estimate, isLoading: isEstimating, isError: estimateError } = useQuery<EstimateData>({
    queryKey: ["/api/admin/report-estimate", report?.id],
    queryFn: async () => {
      const res = await fetch(`/api/admin/report-estimate/${report!.id}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch estimate");
      return res.json();
    },
    enabled: open && !!report?.id,
    staleTime: 5 * 60 * 1000,
  });

  const inflationPct = estimate && finalBudgetVal > 0
    ? ((finalBudgetVal - estimate.estimatedCost) / estimate.estimatedCost) * 100
    : null;

  const { mutate: allocate, isPending } = useMutation({
    mutationFn: async (data: { finalBudget: number; duration: string; requiredSkills: string }) => {
      return apiRequest("POST", `/api/admin/allocate-budget/${report!.id}`, {
        finalBudget: data.finalBudget,
        estimatedCost: estimate!.estimatedCost,
        materialCost: estimate!.materialCost,
        laborCost: estimate!.laborCost,
        duration: data.duration,
        requiredSkills: data.requiredSkills,
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reports/all"] });
      const status = res?.inflationStatus;
      toast({
        title: "Budget Allocated",
        description: status === "Under Investigation"
          ? `⚠️ Budget flagged: inflation ${res?.inflationPercentage?.toFixed(1)}% exceeds threshold`
          : "Contract published to marketplace successfully.",
      });
      reset();
      onOpenChange(false);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to allocate budget.", variant: "destructive" });
    },
  });

  useEffect(() => {
    if (!open) { reset(); setShowComponents(false); }
  }, [open, reset]);

  const onSubmit = (data: any) => {
    if (!estimate) return;
    allocate({ finalBudget: Number(data.finalBudget), duration: data.duration, requiredSkills: data.requiredSkills });
  };

  if (!report) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">Publish Contract</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Review the AI-generated cost estimate, then enter the final budget to publish.
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 py-2">

          {/* ── AI Text Estimate Panel ── */}
          <div className="rounded-xl border bg-muted/40 overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b bg-primary/5">
              <Cpu className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold uppercase tracking-wider text-primary">
                AI System Estimate
              </span>
              {isEstimating && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground ml-auto" />}
            </div>

            {isEstimating && (
              <div className="px-4 py-6 flex items-center justify-center gap-3 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-sm">Analysing report and calculating costs…</span>
              </div>
            )}

            {estimateError && (
              <div className="px-4 py-4 flex items-center gap-2 text-amber-600 text-sm">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                Unable to generate estimate. You may still proceed.
              </div>
            )}

            {estimate && !isEstimating && (
              <div className="p-4 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg border bg-background p-3 text-center">
                    <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground mb-1 font-semibold uppercase tracking-wider">
                      <IndianRupee className="w-3 h-3" /> Estimated
                    </div>
                    <div className="font-mono font-bold text-lg text-foreground" data-testid="estimate-total">
                      {fmt(estimate.estimatedCost)}
                    </div>
                  </div>
                  <div className="rounded-lg border bg-background p-3 text-center">
                    <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground mb-1 font-semibold uppercase tracking-wider">
                      <Package className="w-3 h-3" /> Material
                    </div>
                    <div className="font-mono font-bold text-base text-foreground" data-testid="estimate-material">
                      {fmt(estimate.materialCost)}
                    </div>
                  </div>
                  <div className="rounded-lg border bg-background p-3 text-center">
                    <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground mb-1 font-semibold uppercase tracking-wider">
                      <Hammer className="w-3 h-3" /> Labour
                    </div>
                    <div className="font-mono font-bold text-base text-foreground" data-testid="estimate-labor">
                      {fmt(estimate.laborCost)}
                    </div>
                  </div>
                </div>

                {estimate.components?.length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowComponents(v => !v)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                    >
                      {showComponents ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      {showComponents ? "Hide" : "View"} component breakdown
                    </button>
                    {showComponents && (
                      <div className="mt-2 rounded-lg border overflow-hidden text-xs">
                        <table className="w-full">
                          <thead className="bg-muted text-muted-foreground">
                            <tr>
                              <th className="text-left px-3 py-2 font-semibold">Component</th>
                              <th className="text-right px-3 py-2 font-semibold">Qty</th>
                              <th className="text-right px-3 py-2 font-semibold">Cost</th>
                            </tr>
                          </thead>
                          <tbody>
                            {estimate.components.map((c, i) => (
                              <tr key={i} className="border-t">
                                <td className="px-3 py-1.5">{c.name}</td>
                                <td className="px-3 py-1.5 text-right text-muted-foreground">{c.quantity}</td>
                                <td className="px-3 py-1.5 text-right font-mono">{fmt(c.totalCost)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {estimate.assumptions && (
                  <div className="flex items-start gap-2 text-xs text-muted-foreground">
                    <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                    <span>{estimate.assumptions}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Vision Cost Pipeline Panel ── */}
          {report && (
            <CostEstimationPanel
              report={report}
              claimedCost={finalBudgetVal > 0 ? finalBudgetVal : undefined}
            />
          )}

          {/* ── Final Budget Input ── */}
          <div className="space-y-2">
            <Label htmlFor="finalBudget" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Final Budget Allocation (₹)
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-mono">₹</span>
              <Input
                id="finalBudget"
                type="number"
                className="pl-7 font-mono"
                data-testid="input-final-budget"
                {...register("finalBudget", { required: true, min: 1 })}
                placeholder={estimate ? String(estimate.estimatedCost) : "Enter amount"}
              />
            </div>

            {estimate && inflationPct !== null && finalBudgetVal > 0 && (
              <div className="pt-1">
                <InflationBadge pct={inflationPct} />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="duration" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Estimated Duration
            </Label>
            <Input
              id="duration"
              className="font-mono"
              data-testid="input-duration"
              {...register("duration", { required: true })}
              placeholder="e.g. 2 weeks"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="requiredSkills" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Required Skills (comma separated)
            </Label>
            <Input
              id="requiredSkills"
              data-testid="input-required-skills"
              {...register("requiredSkills", { required: true })}
              placeholder="Road repair, heavy machinery"
            />
          </div>

          <DialogFooter className="pt-4 border-t">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} data-testid="button-cancel">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending || isEstimating || !estimate}
              className="px-8 font-bold"
              data-testid="button-publish"
            >
              {isPending ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Publishing…</>
              ) : "Publish to Marketplace"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
