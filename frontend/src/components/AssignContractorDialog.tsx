import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Report } from "@shared/schema";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiJson } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, AlertTriangle, CheckCircle2, IndianRupee, Clock, BadgeCheck } from "lucide-react";

type CostEstimation = {
  material_cost: number;
  labour_cost: number;
  equipment_cost: number;
  transport_cost: number;
  miscellaneous_cost: number;
  estimated_cost: number;
  confidence: number;
  model_version: string;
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

  // Fetch existing cost estimation
  const { data: costEstimation, isLoading: isLoadingEstimation, error: estimationError } = useQuery<CostEstimation>({
    queryKey: ["/api/cost-estimation", report?.id],
    queryFn: async () => {
      if (!report?.id) return null;
      const res = await fetch(`/api/cost-estimation/${report.id}`);
      if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error("Failed to fetch cost estimation");
      }
      return res.json();
    },
    enabled: !!report?.id && open,
  });

  const { register, handleSubmit, reset, watch, setValue } = useForm<{
    finalBudget: string;
    duration: string;
    requiredSkills: string;
  }>();

  const finalBudgetVal = Number(watch("finalBudget") || 0);

  // Pre-fill budget when cost estimation loads
  useEffect(() => {
    if (costEstimation && costEstimation.estimated_cost) {
      setValue("finalBudget", String(costEstimation.estimated_cost));
    }
  }, [costEstimation, setValue]);

  const inflationPct = costEstimation && finalBudgetVal > 0
    ? ((finalBudgetVal - costEstimation.estimated_cost) / costEstimation.estimated_cost) * 100
    : null;

  const { mutate: allocate, isPending } = useMutation({
    mutationFn: async (data: { finalBudget: number; duration: string; requiredSkills: string[] }) => {
      return apiJson<{ Reports: Report; InflationPercentage: number; InflationStatus: string }>(`/api/admin/allocate-budget/${report!.id}`, { method: "POST", body: JSON.stringify({
        budget: data.finalBudget,
        estimatedCost: costEstimation!.estimated_cost,
        materialCost: costEstimation!.material_cost,
        labourCost: costEstimation!.labour_cost,
        equipmentCost: costEstimation!.equipment_cost,
        transportCost: costEstimation!.transport_cost,
        miscellaneousCost: costEstimation!.miscellaneous_cost,
        duration: data.duration,
        requiredSkills: data.requiredSkills,
      }) });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reports/all"] });
      const status = res.InflationStatus;
      toast({
        title: "Contract Published",
        description: status === "Under Investigation"
          ? `⚠️ Budget flagged: inflation ${res.InflationPercentage.toFixed(1)}% exceeds threshold`
          : "Contract published to marketplace successfully.",
      });
      reset();
      onOpenChange(false);
    },
    onError: (err) => {
      const errorMessage = err?.message?.replace(/^\d{3}:\s*/, "") || "Failed to publish contract.";
      toast({ title: "Error", description: errorMessage, variant: "destructive" });
    },
  });

  useEffect(() => {
    if (!open) { reset(); }
  }, [open, reset]);

  const onSubmit = (data: { finalBudget: string; duration: string; requiredSkills: string }) => {
    if (!costEstimation) {
      toast({ title: "Error", description: "Cost estimation is required to publish contract.", variant: "destructive" });
      return;
    }
    if (!data.duration || data.duration.trim() === "") {
      toast({ title: "Error", description: "Duration is required.", variant: "destructive" });
      return;
    }
    const finalBudget = Number(data.finalBudget);
    if (!Number.isFinite(finalBudget) || finalBudget <= 0) {
      toast({ title: "Error", description: "Final budget must be a positive number.", variant: "destructive" });
      return;
    }
    const skillsArray = data.requiredSkills ? data.requiredSkills.split(",").map(s => s.trim()).filter(Boolean) : [];
    allocate({ finalBudget, duration: data.duration, requiredSkills: skillsArray });
  };

  if (!report) return null;

  const isAlreadyPublished = report.status === "Budget Allocated" || !!report.contractorId;
  const isPublishDisabled = !costEstimation || isLoadingEstimation || isAlreadyPublished;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">Publish Contract</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Review the system-estimated cost and set the final budget to publish to the marketplace.
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 py-2">

          {/* ── System Estimated Cost ── */}
          <div className="space-y-3">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <IndianRupee className="w-3.5 h-3.5" />
              System Estimated Cost
            </Label>
            
            {isLoadingEstimation ? (
              <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-muted/30 border">
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Loading cost estimation...</span>
              </div>
            ) : estimationError ? (
              <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30">
                <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />
                <span className="text-sm text-red-700 dark:text-red-400">Cost estimation unavailable</span>
              </div>
            ) : !costEstimation ? (
              <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30">
                <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span className="text-sm text-amber-700 dark:text-amber-400">Cost estimation not found. Please verify the report first.</span>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-4 py-3 rounded-lg bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-500/30">
                  <span className="text-sm font-bold text-violet-700 dark:text-violet-400">
                    Total Estimate
                  </span>
                  <span className="font-mono font-bold text-lg text-violet-700 dark:text-violet-400">
                    {fmt(costEstimation.estimated_cost)}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground px-1">
                  Generated automatically after report verification using {costEstimation.model_version}
                </p>
                
                {/* Cost breakdown */}
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {[
                    { l: "Material",  v: costEstimation.material_cost },
                    { l: "Labour",    v: costEstimation.labour_cost },
                    { l: "Equipment", v: costEstimation.equipment_cost },
                    { l: "Transport", v: costEstimation.transport_cost },
                  ].map(({ l, v }) => (
                    <div key={l} className="rounded-lg border bg-muted/30 p-2">
                      <div className="text-xs text-muted-foreground">{l}</div>
                      <div className="font-mono font-semibold text-sm">{fmt(v)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── Final Budget ── */}
          {costEstimation && (
            <div className="space-y-2">
              <Label htmlFor="finalBudget" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Final Budget (₹)
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-mono">₹</span>
                <Input
                  id="finalBudget"
                  type="number"
                  className="pl-7 font-mono"
                  data-testid="input-final-budget"
                  {...register("finalBudget", { required: true, min: 1 })}
                  placeholder={String(costEstimation.estimated_cost)}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Adjust the final budget if needed before publishing.
              </p>

              {inflationPct !== null && finalBudgetVal > 0 && (
                <div className="pt-1">
                  <InflationBadge pct={inflationPct} />
                </div>
              )}
            </div>
          )}

          {/* ── Duration ── */}
          {costEstimation && (
            <div className="space-y-2">
              <Label htmlFor="duration" className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Clock className="w-3.5 h-3.5" />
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
          )}

          {/* ── Required Skills ── */}
          {costEstimation && (
            <div className="space-y-2">
              <Label htmlFor="requiredSkills" className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <BadgeCheck className="w-3.5 h-3.5" />
                Required Skills
              </Label>
              <Input
                id="requiredSkills"
                data-testid="input-required-skills"
                {...register("requiredSkills", { required: true })}
                placeholder="Road repair, heavy machinery (comma separated)"
              />
              <p className="text-xs text-muted-foreground">
                Enter the skills required for this contract.
              </p>
            </div>
          )}

          <DialogFooter className="pt-4 border-t">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} data-testid="button-cancel">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPublishDisabled || isPending}
              className="px-8 font-bold"
              data-testid="button-publish"
              title={isAlreadyPublished ? "This contract is already published" : isPublishDisabled ? "Cost estimation is required" : undefined}
            >
              {isPending ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" />Publishing…</>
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
