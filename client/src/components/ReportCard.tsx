import { Report } from "@shared/schema";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, MapPin, AlertTriangle, Activity, History, CheckCircle2, ShieldCheck } from "lucide-react";
import { format } from "date-fns";
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogHeader } from "@/components/ui/dialog";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useSubmitFeedback, useUpdateReportStatus } from "@/hooks/use-reports";

const statusColors: Record<string, string> = {
  "Report Sent": "bg-yellow-100 text-yellow-800 hover:bg-yellow-100",
  "Received": "bg-blue-100 text-blue-800 hover:bg-blue-100",
  "Admin Verified": "bg-purple-100 text-purple-800 hover:bg-purple-100",
  "Budget Allocated": "bg-indigo-100 text-indigo-800 hover:bg-indigo-100",
  "Contractor Selected": "bg-orange-100 text-orange-800 hover:bg-orange-100",
  "Work Started": "bg-cyan-100 text-cyan-800 hover:bg-cyan-100",
  "Work Completed": "bg-green-100 text-green-800 hover:bg-green-100",
  "Feedback Submitted": "bg-gray-100 text-gray-800 hover:bg-gray-100",
};

const STATUS_STEPS = [
  "Report Sent",
  "Received",
  "Admin Verified",
  "Budget Allocated",
  "Contractor Selected",
  "Work Started",
  "Work Completed"
];

const ProgressTracker = ({ currentStatus }: { currentStatus: string }) => {
  const currentIndex = STATUS_STEPS.indexOf(currentStatus);
  const effectiveIndex = currentIndex === -1 && currentStatus === "Feedback Submitted" 
    ? STATUS_STEPS.length - 1 
    : currentIndex;

  return (
    <div className="relative flex justify-between w-full mt-4 mb-8">
      {/* Connector Line */}
      <div className="absolute top-4 left-0 w-full h-0.5 bg-gray-200 -z-10" />
      <div 
        className="absolute top-4 left-0 h-0.5 bg-primary transition-all duration-500 -z-10" 
        style={{ width: `${Math.max(0, (effectiveIndex / (STATUS_STEPS.length - 1)) * 100)}%` }}
      />
      
      {STATUS_STEPS.map((step, index) => {
        const isCompleted = index < effectiveIndex;
        const isCurrent = index === effectiveIndex;
        
        return (
          <div key={step} className="flex flex-col items-center gap-2">
            <div className={`
              w-8 h-8 rounded-full border-2 flex items-center justify-center bg-white transition-colors duration-300
              ${isCompleted || isCurrent ? "border-primary" : "border-gray-300"}
              ${isCompleted ? "bg-primary text-white" : "text-gray-400"}
              ${isCurrent ? "ring-4 ring-primary/20" : ""}
            `}>
              {isCompleted ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <div className={`w-2.5 h-2.5 rounded-full ${isCurrent ? "bg-primary" : "bg-gray-300"}`} />
              )}
            </div>
            <span className={`
              text-[10px] absolute -bottom-6 text-center font-medium max-w-[60px] leading-tight
              ${isCurrent ? "text-primary font-bold" : "text-muted-foreground"}
            `}>
              {step}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export function ReportCard({ 
  report, 
  userRole, 
  onAssignClick 
}: { 
  report: Report; 
  userRole?: string;
  onAssignClick?: () => void;
}) {
  const { mutate: updateStatus, isPending: isUpdating } = useUpdateReportStatus();
  const { mutate: submitFeedback, isPending: isSubmittingFeedback } = useSubmitFeedback();
  
  const [feedback, setFeedback] = useState("");
  const [rating, setRating] = useState(5);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  const handleFeedbackSubmit = () => {
    submitFeedback({ id: report.id, rating, feedback }, {
      onSuccess: () => setIsFeedbackOpen(false)
    });
  };

  const handleStatusChange = (newStatus: string) => {
    updateStatus({ id: report.id, status: newStatus });
  };

  return (
    <Card className="group hover:shadow-xl transition-all duration-500 border-l-4 border-l-primary/20 hover:border-l-primary flex flex-col bg-white overflow-hidden">
      <CardHeader className="pb-3 relative">
        <div className="flex justify-between items-start gap-4">
          <div>
            <Badge variant="outline" className={`${statusColors[report.status]} border-none mb-2 px-3 py-1 font-semibold animate-in fade-in zoom-in duration-500`}>
              {report.status}
            </Badge>
            <h3 className="font-serif font-bold text-xl leading-tight group-hover:text-primary transition-colors">{report.complaintType}</h3>
          </div>
          <div className="text-right">
            <div className={`inline-flex flex-col items-center justify-center w-12 h-12 rounded-full font-mono text-sm font-bold shadow-sm ${
              report.severityScore > 7 ? "bg-red-50 text-red-600 ring-1 ring-red-200" :
              report.severityScore > 4 ? "bg-yellow-50 text-yellow-600 ring-1 ring-yellow-200" :
              "bg-green-50 text-green-600 ring-1 ring-green-200"
            }`}>
              <Activity className="w-3 h-3 mb-0.5" />
              {report.severityScore}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1 uppercase font-bold tracking-wider">Severity</p>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pb-3 text-sm flex-1 space-y-4">
        <div className="flex items-center gap-3 text-muted-foreground bg-gray-50/50 p-2 rounded-lg border border-gray-100/50">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-primary/60" />
            <span className="font-medium text-foreground/80 truncate max-w-[120px]">{report.area}</span>
          </div>
          <span className="text-gray-300">|</span>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-primary/60" />
            <span>{format(new Date(report.timestamp), 'MMM d')}</span>
          </div>
        </div>
        
        <p className="text-foreground/70 leading-relaxed line-clamp-3 italic">"{report.description}"</p>
        
        {report.aiSummary && (
          <div className="bg-gradient-to-br from-primary/5 to-transparent p-3 rounded-lg border border-primary/10 shadow-sm">
            <p className="text-[10px] font-bold text-primary mb-1.5 flex items-center gap-1 uppercase tracking-tighter">
              <Activity className="w-3 h-3" /> AI Verification Note
            </p>
            <p className="text-xs text-foreground/80 leading-snug">{report.aiSummary}</p>
          </div>
        )}

        {userRole === "citizen" && (
          <div className="py-2 border-t border-dashed px-1">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-primary/70 mb-4 uppercase tracking-widest">
              <History className="w-3 h-3" />
              Live Blockchain Status
            </div>
            <ProgressTracker currentStatus={report.status} />
          </div>
        )}

        {report.budget && (
           <div className="mt-4 grid grid-cols-2 gap-3">
             <div className="bg-primary/5 p-2.5 rounded-lg border border-primary/10 group-hover:bg-primary/10 transition-colors">
               <span className="text-[10px] text-primary/60 block font-bold uppercase tracking-tighter">Allocated Budget</span>
               <span className="font-mono font-bold text-lg text-primary">${report.budget.toLocaleString()}</span>
             </div>
             <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100">
               <span className="text-[10px] text-muted-foreground block font-bold uppercase tracking-tighter">Target Timeline</span>
               <span className="font-mono font-bold text-gray-700">{report.duration}</span>
             </div>
           </div>
        )}
      </CardContent>

      <CardFooter className="pt-0 flex gap-2 justify-end flex-wrap border-t bg-gray-50/30 mt-auto p-4 group-hover:bg-gray-50/50 transition-colors">
        {userRole === "citizen" && report.status === "Work Completed" && !report.citizenRating && (
          <Dialog open={isFeedbackOpen} onOpenChange={setIsFeedbackOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="default" className="w-full shadow-md hover:shadow-lg transition-all font-bold">
                Rate Completion & Close
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Rate Completed Work</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Rating (1-5)</Label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((r) => (
                      <Button
                        key={r}
                        variant={rating === r ? "default" : "outline"}
                        size="icon"
                        onClick={() => setRating(r)}
                        className="w-10 h-10"
                      >
                        {r}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Feedback</Label>
                  <Textarea 
                    value={feedback} 
                    onChange={(e) => setFeedback(e.target.value)} 
                    placeholder="Was the work done satisfactorily?"
                  />
                </div>
                <Button onClick={handleFeedbackSubmit} disabled={isSubmittingFeedback} className="w-full">
                  {isSubmittingFeedback ? "Submitting..." : "Submit Rating"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {userRole === "contractor" && report.status === "Contractor Selected" && (
          <Button size="sm" className="w-full" onClick={() => handleStatusChange("Work Started")} disabled={isUpdating}>
            Start Work
          </Button>
        )}
        {userRole === "contractor" && report.status === "Work Started" && (
          <Button size="sm" className="w-full" onClick={() => handleStatusChange("Work Completed")} disabled={isUpdating}>
            Complete Work
          </Button>
        )}

        {userRole === "admin" && report.status === "Report Sent" && (
          <Button size="sm" className="w-full font-bold shadow-sm" onClick={() => handleStatusChange("Received")} disabled={isUpdating}>
            Acknowledge Receipt
          </Button>
        )}
        {userRole === "admin" && report.status === "Received" && (
          <Button size="sm" className="w-full font-bold shadow-sm" onClick={() => handleStatusChange("Admin Verified")} disabled={isUpdating}>
            Verify Authenticity
          </Button>
        )}
        {userRole === "admin" && report.status === "Admin Verified" && !report.budget && (
          <Button size="sm" className="w-full font-bold shadow-sm bg-primary hover:bg-primary/90" onClick={() => onAssignClick && onAssignClick()}>
            Publish to Marketplace
          </Button>
        )}
        {userRole === "admin" && (report.status === "Admin Verified" || report.status === "Budget Allocated") && report.budget && !report.contractorId && (
          <div className="text-xs font-bold text-primary/70 bg-primary/5 border border-primary/10 p-3 rounded-lg w-full text-center flex items-center justify-center gap-2 animate-pulse">
            <History className="w-3 h-3" />
            Awaiting Contractor Claim
          </div>
        )}

        {userRole === "citizen" && report.status !== "Work Completed" && report.status !== "Feedback Submitted" && (
          <div className="flex items-center justify-center gap-2 text-[10px] text-muted-foreground/60 font-mono w-full text-center mt-2">
            <ShieldCheck className="w-3 h-3" />
            IMMUTABLE_LEDGER_SYNC_ACTIVE
          </div>
        )}
      </CardFooter>
    </Card>
  );
}
