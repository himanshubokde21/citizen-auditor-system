import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Report } from "@shared/schema";
import { useAssignContractor } from "@/hooks/use-reports";
import { useState } from "react";
import { useForm } from "react-hook-form";

export function AssignContractorDialog({ 
  report, 
  open, 
  onOpenChange 
}: { 
  report: Report | null; 
  open: boolean; 
  onOpenChange: (open: boolean) => void; 
}) {
  const { mutate, isPending } = useAssignContractor();
  const { register, handleSubmit, reset } = useForm();

  // In a real app, we would fetch a list of contractors here to populate a select dropdown.
  // For this hackathon version, we might just enter an ID or simulate it.
  // Or better, fetch users with role='contractor'. 
  // To keep it simple as per instructions, let's just input budget/duration details
  // and maybe a contractor ID text field (mocked).

  const onSubmit = (data: any) => {
    if (!report) return;
    
    mutate({
      id: report.id,
      contractorId: "", // No longer assigning a specific contractor here
      budget: Number(data.budget),
      duration: data.duration,
      requiredSkills: data.requiredSkills
    }, {
      onSuccess: () => {
        reset();
        onOpenChange(false);
      },
      onError: (error: any) => {
        console.error("Mutation failed:", error);
      }
    });
  };

  if (!report) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">Publish Contract</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Allocate budget and define requirements to publish this report to the marketplace.
          </p>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="budget" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Budget Allocation ($)
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input 
                  id="budget"
                  type="number" 
                  className="pl-7 font-mono"
                  {...register("budget", { required: true })} 
                  placeholder="5000" 
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="duration" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Estimated Duration
              </Label>
              <Input 
                id="duration"
                className="font-mono"
                {...register("duration", { required: true })} 
                placeholder="2 weeks" 
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="requiredSkills" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Required Skills (comma separated)
              </Label>
              <Input 
                id="requiredSkills"
                {...register("requiredSkills", { required: true })} 
                placeholder="Road repair, heavy machinery" 
              />
            </div>
          </div>
          
          <DialogFooter className="pt-4 border-t">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending} className="px-8 font-bold">
              {isPending ? "Publishing..." : "Publish to Marketplace"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
