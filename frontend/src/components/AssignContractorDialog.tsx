import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Report } from "@shared/schema";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiJson } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { CostEstimationPanel } from "./CostEstimationPanel";

type PricingResult = {
  material_cost: number; labor_cost: number; equipment_cost: number;
  transport_cost: number; overhead_cost: number; total: number;
};

function fmt(n: number) { return "₹" + n.toLocaleString("en-IN"); }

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
  const [pipelineResult, setPipelineResult] = useState<PricingResult | null>(null);

  const { register, handleSubmit, reset, watch, setValue } = useForm<{
    finalBudget: string;
    duration: string;
    requiredSkills: string;
  }>();

  const finalBudgetVal = Number(watch("finalBudget") || 0);

  const inflationPct = pipelineResult && finalBudgetVal > 0
    ? ((finalBudgetVal - pipelineResult.total) / pipelineResult.total) * 100
    : null;

  // When pipeline completes, pre-fill the budget field
  function handleEstimateReady(pricing: PricingResult) {
    setPipelineResult(pricing);
    setValue("finalBudget", String(pricing.total));
  }

  const { mutate: allocate, isPending } = useMutation({
    mutationFn: async (data: { finalBudget: number; duration: string; requiredSkills: string }) => {
      return apiJson(`/api/admin/allocate-budget/${report!.id}`, { method: "POST", body: JSON.stringify({
        budget: data.finalBudget,
        finalBudget: data.finalBudget,
        estimatedCost: pipelineResult!.total,
        materialCost: pipelineResult!.material_cost,
        labourCost: pipelineResult!.labor_cost,
        laborCost: pipelineResult!.labor_cost,
        equipmentCost: pipelineResult!.equipment_cost,
        transportCost: pipelineResult!.transport_cost,
        miscellaneousCost: pipelineResult!.miscellaneous_cost,
        duration: data.duration,
        requiredSkills: [],
      }) }, ["Reports"]);
    },
    onSuccess: (res) => {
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
    if (!open) { reset(); setPipelineResult(null); }
  }, [open, reset]);

  const onSubmit = (data: { finalBudget: string; duration: string; requiredSkills: string }) => {
    if (!pipelineResult) return;
    allocate({ finalBudget: Number(data.finalBudget), duration: data.duration, requiredSkills: data.requiredSkills });
  };

  if (!report) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">Publish Contract</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Run the AI pipeline to estimate repair costs, then set the final budget to publish.
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 py-2">

          {/* ── AI Cost Pipeline (replaces old estimate panel) ── */}
          <CostEstimationPanel
            report={report}
            claimedCost={finalBudgetVal > 0 ? finalBudgetVal : undefined}
            onEstimateReady={handleEstimateReady}
          />

          {/* ── Budget Input (shown after pipeline runs) ── */}
          {pipelineResult && (
            <>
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
                    placeholder={String(pipelineResult.total)}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  AI estimate: <span className="font-mono font-semibold text-foreground">{fmt(pipelineResult.total)}</span>
                  {" — "}adjust if needed before publishing.
                </p>

                {inflationPct !== null && finalBudgetVal > 0 && (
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
            </>
          )}

          <DialogFooter className="pt-4 border-t">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} data-testid="button-cancel">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending || !pipelineResult}
              className="px-8 font-bold"
              data-testid="button-publish"
              title={!pipelineResult ? "Run the AI pipeline first" : undefined}
            >
              {isPending ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" />Publishing…</>
              ) : !pipelineResult ? (
                "Run Pipeline First"
              ) : (
                "Publish to Marketplace"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
