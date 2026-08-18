import { Report } from "@shared/schema";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Calendar, MapPin, Activity, History, CheckCircle2, ShieldCheck,
  Languages, Loader2, Gavel, ClipboardList, Pencil, RefreshCw,
  AlertTriangle, Flag, ShieldAlert, AlertCircle, Zap
} from "lucide-react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogTitle, DialogHeader, DialogDescription } from "@/components/ui/dialog";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useSubmitFeedback, useUpdateReportStatus, useUpdateProgress, useReportBids, useFlagReport } from "@/hooks/use-reports";
import { useMutation } from "@tanstack/react-query";
import { apiJson, apiRequest } from "@/lib/queryClient";
import { DialogTrigger } from "@radix-ui/react-dialog";
import { BidsDialog } from "./BidsDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FLAG_CATEGORIES, FLAG_CATEGORY_LABELS, type FlagCategory } from "@shared/schema";

const statusColors: Record<string, string> = {
  "Report Sent": "bg-pink-100 text-pink-800 dark:bg-pink-500/15 dark:text-pink-300",
  "Received": "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  "Admin Verified": "bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300",
  "Budget Allocated": "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  "Contractor Selected": "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  "Work Started": "bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300",
  "Work Completed": "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-500/15 dark:text-fuchsia-300",
  "Feedback Submitted": "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  "Under Investigation": "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
  "Cancelled": "bg-red-100 text-red-900 dark:bg-red-500/20 dark:text-red-300",
};

const STATUS_STEPS = [
  "Report Sent", "Received", "Admin Verified", "Budget Allocated",
  "Contractor Selected", "Work Started", "Work Completed"
];

const ProgressTracker = ({ currentStatus }: { currentStatus: string }) => {
  const currentIndex = STATUS_STEPS.indexOf(currentStatus);
  const effectiveIndex = currentIndex === -1 && (currentStatus === "Feedback Submitted" || currentStatus === "Work Completed")
    ? STATUS_STEPS.length - 1 : currentIndex;

  return (
    <div className="relative flex justify-between w-full mt-4 mb-8">
      <div className="absolute top-4 left-0 w-full h-0.5 bg-border -z-10" />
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
              w-8 h-8 rounded-full border-2 flex items-center justify-center bg-card transition-colors duration-300
              ${isCompleted || isCurrent ? "border-primary" : "border-border"}
              ${isCompleted ? "bg-primary text-primary-foreground" : "text-muted-foreground"}
              ${isCurrent ? "ring-4 ring-primary/20" : ""}
            `}>
              {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : (
                <div className={`w-2.5 h-2.5 rounded-full ${isCurrent ? "bg-primary" : "bg-muted-foreground/40"}`} />
              )}
            </div>
            <span className={`text-[10px] absolute -bottom-6 text-center font-medium max-w-[60px] leading-tight
              ${isCurrent ? "text-primary font-bold" : "text-muted-foreground"}`}>
              {step}
            </span>
          </div>
        );
      })}
    </div>
  );
};

type TranslationResult = {
  translatedDescription: string;
  originalDescription: string;
  languageCode: string;
  languageName: string;
  alreadyEnglish?: boolean;
  fromCache?: boolean;
};

// Client-side check for non-Latin (Indian script) characters
function textHasNonLatin(text: string): boolean {
  for (const char of text) {
    const cp = char.codePointAt(0) ?? 0;
    if (cp > 0x024F) return true;
  }
  return false;
}

const LANG_NAMES: Record<string, string> = {
  hi: "Hindi", mr: "Marathi", bn: "Bengali", ta: "Tamil", te: "Telugu",
  gu: "Gujarati", kn: "Kannada", ml: "Malayalam", pa: "Punjabi", or: "Odia",
  as: "Assamese", ur: "Urdu", ne: "Nepali", sa: "Sanskrit", sd: "Sindhi",
  ks: "Kashmiri", mai: "Maithili", doi: "Dogri", kok: "Konkani",
  mni: "Manipuri", sat: "Santali", bo: "Bodo",
};

function langName(code: string): string {
  return LANG_NAMES[code] ?? code.toUpperCase();
}

export function ReportCard({
  report,
  userRole,
  onAssignClick,
  flagCount = 0,
}: {
  report: Report;
  userRole?: string;
  onAssignClick?: () => void;
  flagCount?: number;
}) {
  const { mutate: updateStatus, isPending: isUpdating } = useUpdateReportStatus();
  const { mutate: submitFeedback, isPending: isSubmittingFeedback } = useSubmitFeedback();
  const { mutate: updateProgress, isPending: isUpdatingProgress } = useUpdateProgress();
  const { mutate: flagReport, isPending: isFlagging } = useFlagReport();

  const [feedback, setFeedback] = useState("");
  const [rating, setRating] = useState(5);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [isTranslationOpen, setIsTranslationOpen] = useState(false);
  const [isBidsOpen, setIsBidsOpen] = useState(false);
  const [isProgressOpen, setIsProgressOpen] = useState(false);
  const [isWhistleblowOpen, setIsWhistleblowOpen] = useState(false);
  const [progressText, setProgressText] = useState(report.progressNote || "");
  const [translationResult, setTranslationResult] = useState<TranslationResult | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [flagCategory, setFlagCategory] = useState<FlagCategory>("other");
  const [flagReason, setFlagReason] = useState("");
  const [hasFlagged, setHasFlagged] = useState(false);

  // Bids count for admin badge
  const { data: bids } = useReportBids(
    userRole === "admin" && report.status === "Budget Allocated" ? report.id : null
  );
  const bidCount = (bids as any[] | undefined)?.length ?? 0;

  // Compute corruption risk badge
  function computeCorruptionRisk(): { level: "critical" | "high" | "medium" | "low"; label: string; icon: React.ReactNode; color: string } {
    const hasCitizenFlags = flagCount > 0 || hasFlagged;
    const isDirectAssignment = report.contractorId && bidCount === 0;
    const isSingleBidContract = bidCount === 1;
    
    if (hasCitizenFlags && (isDirectAssignment || isSingleBidContract)) {
      return {
        level: "critical",
        label: "Critical Risk",
        icon: <Zap className="w-3 h-3" />,
        color: "bg-red-100 text-red-800 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30"
      };
    }
    if (hasCitizenFlags || isDirectAssignment) {
      return {
        level: "high",
        label: "High Risk",
        icon: <AlertTriangle className="w-3 h-3" />,
        color: "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30"
      };
    }
    if (isSingleBidContract && report.contractorId) {
      return {
        level: "high",
        label: "High Risk",
        icon: <AlertTriangle className="w-3 h-3" />,
        color: "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30"
      };
    }
    if (isSingleBidContract) {
      return {
        level: "medium",
        label: "Medium Risk",
        icon: <AlertCircle className="w-3 h-3" />,
        color: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30"
      };
    }
    return {
      level: "low",
      label: "Low Risk",
      icon: <CheckCircle2 className="w-3 h-3 text-green-600 dark:text-green-400" />,
      color: "bg-green-50 text-green-700 border-green-200 dark:bg-green-500/15 dark:text-green-300 dark:border-green-500/30"
    };
  }

  const riskProfile = computeCorruptionRisk();

  // Detect if the report text appears to be non-Latin but was cached as "en"
  // This happens when Gemini misidentified the language at submission time
  const originalText = report.descriptionOriginal || report.description;
  const isMisdetectedEnglish =
    report.languageCode === "en" && textHasNonLatin(originalText);

  // Build initial translation from DB fields — skip if language was misdetected
  const initialTranslation: TranslationResult | null =
    report.descriptionTranslated &&
    report.descriptionOriginal &&
    report.languageCode &&
    report.languageCode !== "en" &&
    !isMisdetectedEnglish
      ? {
          translatedDescription: report.descriptionTranslated,
          originalDescription: report.descriptionOriginal,
          languageCode: report.languageCode,
          languageName: langName(report.languageCode),
          fromCache: true,
        }
      : null;

  const activeTranslation = translationResult ?? initialTranslation;

  const reportImages = (() => {
    try {
      const parsed = report.images ? JSON.parse(report.images) : [];
      return Array.isArray(parsed) ? parsed.filter((image) => typeof image?.url === "string") as { url: string }[] : [];
    } catch {
      return [];
    }
  })();

  const displayText = showOriginal
    ? (activeTranslation?.originalDescription ?? report.descriptionOriginal ?? report.description)
    : (activeTranslation?.translatedDescription ?? report.descriptionTranslated ?? report.description);

  const hasNonEnglish = activeTranslation && !activeTranslation.alreadyEnglish;
  const detectedLangCode = activeTranslation?.languageCode;
  const detectedLangName = activeTranslation?.languageName ?? (detectedLangCode ? langName(detectedLangCode) : null);

  const { mutate: translateReport, isPending: isTranslating } = useMutation({
    mutationFn: async () => {
      return apiJson<TranslationResult>(`/api/reports/${report.id}/translate`, { method: "POST" }, ["TranslatedReportData"]);
    },
    onSuccess: (data) => setTranslationResult(data),
  });

  const handleTranslateClick = () => {
    setIsTranslationOpen(true);
    // If there's already a fresh API result, reuse it
    if (translationResult) return;
    // If cached DB data is reliable (not a misdetected "en"), use it directly
    if (initialTranslation && !isMisdetectedEnglish) return;
    // Otherwise always call API — this also corrects misdetected "en" reports
    translateReport();
  };

  const handleFeedbackSubmit = () => {
    submitFeedback({ id: report.id, rating, feedback }, {
      onSuccess: () => setIsFeedbackOpen(false)
    });
  };

  const handleProgressSubmit = () => {
    updateProgress({ reportId: report.id, progressNote: progressText }, {
      onSuccess: () => setIsProgressOpen(false)
    });
  };

  const handleStatusChange = (newStatus: string) => {
    if (userRole === "contractor") {
      updateProgress({ reportId: report.id, status: newStatus });
    } else {
      updateStatus({ id: report.id, status: newStatus });
    }
  };

  return (
    <Card className="group hover:shadow-xl transition-all duration-500 border-l-4 border-l-primary/20 hover:border-l-primary flex flex-col bg-card overflow-hidden">
      <CardHeader className="pb-3 relative">
        <div className="flex justify-between items-start gap-4">
          <div>
            <Badge variant="outline" className={`${statusColors[report.status]} border-none mb-2 px-3 py-1 font-semibold`}>
              {report.status}
            </Badge>
            <h3 className="font-serif font-bold text-xl leading-tight group-hover:text-primary transition-colors">{report.complaintType}</h3>
          </div>
          <div className="text-right flex flex-col items-end gap-1">
            {riskProfile.level !== "low" && (
              <div className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded border text-[10px] ${riskProfile.color}`}>
                {riskProfile.icon}
                {riskProfile.label}
              </div>
            )}
            <div className={`inline-flex items-center gap-1 font-mono text-sm font-bold px-2 py-1 rounded shadow-sm ${
              report.severityScore > 70 ? "bg-red-50 text-red-600 ring-1 ring-red-200 dark:bg-red-500/15 dark:text-red-400 dark:ring-red-500/30" :
              report.severityScore > 35 ? "bg-yellow-50 text-yellow-600 ring-1 ring-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-400 dark:ring-yellow-500/30" :
              "bg-green-50 text-green-600 ring-1 ring-green-200 dark:bg-green-500/15 dark:text-green-400 dark:ring-green-500/30"
            }`}>
              <Activity className="w-3 h-3" />
              {report.severityScore}/100
            </div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Severity</p>
            {(flagCount > 0 || hasFlagged) && (
              <div className="inline-flex items-center gap-1 bg-orange-50 text-orange-700 ring-1 ring-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-500/30 font-bold px-2 py-0.5 rounded text-[10px]">
                <Flag className="w-3 h-3" />
                {flagCount + (hasFlagged && flagCount === 0 ? 1 : 0)} Flag{(flagCount + (hasFlagged && flagCount === 0 ? 1 : 0)) !== 1 ? "s" : ""}
              </div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pb-3 text-sm flex-1 space-y-4">
        <div className="flex items-center gap-3 text-muted-foreground bg-muted/50 p-2 rounded-lg border border-border/50 flex-wrap">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-primary/60" />
            <span className="font-medium text-foreground/80 truncate max-w-[120px]">{report.area}</span>
          </div>
          <span className="text-border">|</span>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-primary/60" />
            <span>{format(new Date(report.timestamp), 'MMM d')}</span>
          </div>
          {hasNonEnglish && detectedLangCode && (
            <>
              <span className="text-border">|</span>
              <div className="flex items-center gap-1 text-primary/70">
                <Languages className="w-3.5 h-3.5" />
                <span className="text-[11px] font-semibold">{detectedLangName} ({detectedLangCode})</span>
              </div>
            </>
          )}
          {isMisdetectedEnglish && !translationResult && (
            <>
              <span className="text-border">|</span>
              <div className="flex items-center gap-1 text-amber-600">
                <Languages className="w-3.5 h-3.5" />
                <span className="text-[11px] font-semibold">Non-English</span>
              </div>
            </>
          )}
        </div>

        {/* Description with language toggle */}
        <div className="space-y-1.5">
          {hasNonEnglish && (
            <div className="flex items-center gap-1 rounded-lg overflow-hidden border border-primary/20 w-fit text-[11px] font-semibold">
              <button
                onClick={() => setShowOriginal(false)}
                className={`px-2.5 py-1 transition-colors ${!showOriginal ? "bg-primary text-white" : "bg-transparent text-primary/70 hover:bg-primary/5"}`}
                data-testid={`toggle-english-${report.id}`}
              >
                English
              </button>
              <button
                onClick={() => setShowOriginal(true)}
                className={`px-2.5 py-1 transition-colors ${showOriginal ? "bg-primary text-white" : "bg-transparent text-primary/70 hover:bg-primary/5"}`}
                data-testid={`toggle-original-${report.id}`}
              >
                {detectedLangName ?? "Original"}
              </button>
            </div>
          )}
          <p className="text-foreground/70 leading-relaxed line-clamp-3 italic" style={{ unicodeBidi: "plaintext" }}>
            "{displayText}"
          </p>
        </div>

        {report.aiSummary && (
          <div className="bg-gradient-to-br from-primary/5 to-transparent p-3 rounded-lg border border-primary/10">
            <p className="text-[10px] font-bold text-primary mb-1.5 flex items-center gap-1 uppercase tracking-tighter">
              <Activity className="w-3 h-3" /> AI Verification Note
            </p>
            <p className="text-xs text-foreground/80 leading-snug">{report.aiSummary}</p>
          </div>
        )}

        {/* Progress note */}
        {report.progressNote && (
          <div className="bg-teal-50 border border-teal-200 rounded-lg p-3 dark:bg-teal-500/10 dark:border-teal-500/25">
            <p className="text-[10px] font-bold text-teal-700 dark:text-teal-400 mb-1 flex items-center gap-1 uppercase tracking-wider">
              <ClipboardList className="w-3 h-3" /> Contractor Progress Update
            </p>
            <p className="text-xs text-teal-800 dark:text-teal-300 leading-snug">{report.progressNote}</p>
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
              <span className="font-mono font-bold text-lg text-primary">₹{report.budget.toLocaleString("en-IN")}</span>
            </div>
            <div className="bg-muted p-2.5 rounded-lg border border-border">
              <span className="text-[10px] text-muted-foreground block font-bold uppercase tracking-tighter">Target Timeline</span>
              <span className="font-mono font-bold text-foreground/80">{report.duration}</span>
            </div>
          </div>
        )}
      </CardContent>

      {/* ── View Details / AI Translation Dialog ─────────────────────────── */}
      <Dialog open={isTranslationOpen} onOpenChange={setIsTranslationOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {userRole === "admin" || userRole === "contractor"
                ? <><ClipboardList className="w-5 h-5 text-primary" /> Report Details</>
                : <><Languages className="w-5 h-5 text-primary" /> AI Translation</>}
            </DialogTitle>
            <DialogDescription>
              {userRole === "admin" || userRole === "contractor"
                ? "Full report description and translation (if applicable)"
                : "Report description translated to English using Gemini AI"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {(userRole === "admin" || userRole === "contractor") && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Full Description (English)</p>
                <div className="bg-primary/5 border border-primary/15 rounded-lg p-3 text-sm text-foreground leading-relaxed">
                  {report.description}
                </div>
              </div>
            )}
            {(userRole === "admin" || userRole === "contractor") && reportImages.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Site Photos</p>
                <div className="grid grid-cols-2 gap-2">
                  {reportImages.map((image, index) => (
                    <img
                      key={`${report.id}-image-${index}`}
                      src={image.url}
                      alt={`Report site photo ${index + 1}`}
                      className="h-28 w-full rounded-lg border object-cover bg-muted"
                      data-testid={`report-image-${report.id}-${index}`}
                    />
                  ))}
                </div>
              </div>
            )}
            {isTranslating && (
              <div className="flex items-center justify-center gap-3 py-8 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                <span className="text-sm font-medium">Detecting language and translating...</span>
              </div>
            )}
            {!isTranslating && activeTranslation && !activeTranslation.alreadyEnglish && (
              <>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Detected Language:</span>
                  <Badge variant="outline" className="text-primary border-primary/30 bg-primary/5 text-xs font-bold">
                    <Languages className="w-3 h-3 mr-1" />
                    {activeTranslation.languageName} ({activeTranslation.languageCode.toUpperCase()})
                  </Badge>
                  {activeTranslation.fromCache && (
                    <span className="text-[10px] text-muted-foreground">(cached)</span>
                  )}
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Original ({activeTranslation.languageName})
                  </p>
                  <div className="bg-muted border border-border rounded-lg p-3 text-sm text-foreground/80 leading-relaxed"
                    style={{ unicodeBidi: "plaintext", fontFamily: "system-ui, sans-serif" }}>
                    {activeTranslation.originalDescription}
                  </div>
                </div>
                {userRole === "citizen" && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-primary flex items-center gap-1">
                      <Languages className="w-3 h-3" /> English Translation
                    </p>
                    <div className="bg-primary/5 border border-primary/15 rounded-lg p-3 text-sm text-foreground leading-relaxed">
                      {activeTranslation.translatedDescription}
                    </div>
                  </div>
                )}
              </>
            )}
            {!isTranslating && activeTranslation?.alreadyEnglish && userRole !== "admin" && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-sm text-green-800 dark:bg-green-500/10 dark:border-green-500/25 dark:text-green-300 flex items-center gap-2">
                <Languages className="w-4 h-4 shrink-0" />
                This report was already written in English — no translation needed.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Whistleblow Dialog ────────────────────────────────────────────── */}
      <Dialog open={isWhistleblowOpen} onOpenChange={setIsWhistleblowOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-orange-700">
              <ShieldAlert className="w-5 h-5" /> Flag as Suspicious
            </DialogTitle>
            <DialogDescription>
              This report will be flagged for review by higher authorities. Your identity is protected.
              All flags are permanently recorded on the blockchain.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Category of Concern</Label>
              <Select value={flagCategory} onValueChange={(v) => setFlagCategory(v as FlagCategory)}>
                <SelectTrigger data-testid="select-flag-category">
                  <SelectValue placeholder="Select category..." />
                </SelectTrigger>
                <SelectContent>
                  {FLAG_CATEGORIES.map(cat => (
                    <SelectItem key={cat} value={cat}>{FLAG_CATEGORY_LABELS[cat]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Your Evidence / Reason</Label>
              <Textarea
                value={flagReason}
                onChange={(e) => setFlagReason(e.target.value)}
                rows={4}
                placeholder="Describe what you observed (minimum 10 characters). e.g. Budget is 3x higher than similar projects in the area."
                className="resize-none"
                data-testid="input-flag-reason"
              />
              <p className="text-[11px] text-muted-foreground">
                {flagReason.length < 10 ? `${10 - flagReason.length} more characters needed` : "Ready to submit"}
              </p>
            </div>
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-xs text-orange-700 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>False flags undermine public trust. Only flag when you have genuine evidence of wrongdoing.</span>
            </div>
            <Button
              onClick={() => {
                flagReport({ reportId: report.id, category: flagCategory, reason: flagReason }, {
                  onSuccess: () => { setIsWhistleblowOpen(false); setHasFlagged(true); setFlagReason(""); },
                });
              }}
              disabled={isFlagging || flagReason.trim().length < 10}
              className="w-full font-bold bg-orange-600 hover:bg-orange-700 text-white"
              data-testid={`button-submit-flag-${report.id}`}
            >
              {isFlagging ? (
                <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Recording to Blockchain...</>
              ) : (
                <><ShieldAlert className="w-4 h-4 mr-1.5" /> Submit Whistleblow Report</>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Bids Dialog (admin) ───────────────────────────────────────────── */}
      <BidsDialog report={report} open={isBidsOpen} onOpenChange={setIsBidsOpen} />

      {/* ── Progress Dialog (contractor) ──────────────────────────────────── */}
      <Dialog open={isProgressOpen} onOpenChange={setIsProgressOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-teal-600" /> Log Progress Update
            </DialogTitle>
            <DialogDescription>
              Describe the current state of work. This will be visible on all dashboards and the Public Ledger.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {report.progressNote && (
              <div className="text-xs text-muted-foreground bg-gray-50 p-2 rounded border italic">
                Current: "{report.progressNote}"
              </div>
            )}
            <Textarea
              value={progressText}
              onChange={(e) => setProgressText(e.target.value)}
              rows={4}
              placeholder="e.g. Road surface cleared and initial preparation complete. Equipment on site."
              className="resize-none"
              data-testid="input-progress-note"
            />
            <Button
              onClick={handleProgressSubmit}
              disabled={isUpdatingProgress || !progressText.trim()}
              className="w-full font-bold bg-teal-600 hover:bg-teal-700"
              data-testid="button-submit-progress"
            >
              {isUpdatingProgress ? (
                <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Logging to Blockchain...</>
              ) : (
                <><ClipboardList className="w-4 h-4 mr-1.5" /> Submit Progress Update</>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <CardFooter className="pt-0 flex flex-col gap-2 justify-end border-t bg-gray-50/30 mt-auto p-4 group-hover:bg-gray-50/50 transition-colors">
        {/* ─── View Details (admin) / AI Translation (others) ───── */}
        <Button
          size="sm"
          variant="outline"
          className={`w-full font-semibold border-primary/30 hover:bg-primary/5 ${
            isMisdetectedEnglish && !translationResult && userRole !== "admin"
              ? "text-amber-600 border-amber-300 hover:bg-amber-50"
              : "text-primary"
          }`}
          onClick={handleTranslateClick}
          disabled={isTranslating}
          data-testid={`button-ai-translate-${report.id}`}
        >
          {isTranslating
            ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
            : userRole === "admin" || userRole === "contractor"
              ? <ClipboardList className="w-3.5 h-3.5 mr-1.5" />
              : <Languages className="w-3.5 h-3.5 mr-1.5" />}
          {userRole === "admin" || userRole === "contractor"
            ? "View Details"
            : isMisdetectedEnglish && !translationResult
              ? "Detect & Translate"
              : "View Translation"}
        </Button>

        {/* ─── Admin actions ───────────────────────────────────── */}

        {userRole === "admin" && report.status === "Report Sent" && (
          <Button size="sm" className="w-full font-bold" onClick={() => handleStatusChange("report Received")} disabled={isUpdating}>
            Acknowledge Receipt
          </Button>
        )}
        {userRole === "admin" && report.status === "Received" && (
          <Button size="sm" className="w-full font-bold" onClick={() => handleStatusChange("report varified")} disabled={isUpdating}>
            Verify Authenticity
          </Button>
        )}
        {userRole === "admin" && report.status === "Admin Verified" && !report.budget && (
          <Button size="sm" className="w-full font-bold bg-primary hover:bg-primary/90" onClick={() => onAssignClick && onAssignClick()}>
            Publish to Marketplace
          </Button>
        )}

        {/* View bids button for Budget Allocated */}
        {userRole === "admin" && report.status === "Budget Allocated" && (
          <Button
            size="sm"
            className="w-full font-bold gap-2"
            variant="default"
            onClick={() => setIsBidsOpen(true)}
            data-testid={`button-view-bids-${report.id}`}
          >
            <Gavel className="w-3.5 h-3.5" />
            View Bids {bidCount > 0 && `(${bidCount})`}
          </Button>
        )}

        {userRole === "admin" && report.status === "Budget Allocated" && report.budget && !report.contractorId && bidCount === 0 && (
          <div className="text-xs font-bold text-primary/70 bg-primary/5 border border-primary/10 p-2.5 rounded-lg w-full text-center flex items-center justify-center gap-2 animate-pulse">
            <History className="w-3 h-3" />
            Awaiting Contractor Bids
          </div>
        )}

        {userRole === "admin" && report.status === "Contractor Selected" && (
          <div className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 p-2.5 rounded-lg w-full text-center">
            Contractor assigned — awaiting work start
          </div>
        )}

        {/* ─── Contractor actions ──────────────────────────────── */}
        {userRole === "contractor" && report.status === "Contractor Selected" && (
          <Button size="sm" className="w-full font-bold" onClick={() => handleStatusChange("work started")} disabled={isUpdating || isUpdatingProgress}>
            Start Work
          </Button>
        )}
        {userRole === "contractor" && report.status === "Work Started" && (
          <>
            <Button
              size="sm"
              variant="outline"
              className="w-full font-semibold border-teal-300 text-teal-700 hover:bg-teal-50"
              onClick={() => setIsProgressOpen(true)}
              data-testid={`button-log-progress-${report.id}`}
            >
              <ClipboardList className="w-3.5 h-3.5 mr-1.5" />
              {report.progressNote ? "Update Progress" : "Log Progress"}
            </Button>
            <Button size="sm" className="w-full font-bold" onClick={() => handleStatusChange("work done")} disabled={isUpdating || isUpdatingProgress}>
              <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
              Mark as Complete
            </Button>
          </>
        )}

        {/* ─── Citizen actions ────────────────────────────────── */}
        {userRole === "citizen" && report.status === "Work Completed" && !report.citizenRating && (
          <Dialog open={isFeedbackOpen} onOpenChange={setIsFeedbackOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="default" className="w-full shadow-md font-bold">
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
                      <Button key={r} variant={rating === r ? "default" : "outline"} size="icon" onClick={() => setRating(r)} className="w-10 h-10">
                        {r}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Feedback</Label>
                  <Textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Was the work done satisfactorily?" />
                </div>
                <Button onClick={handleFeedbackSubmit} disabled={isSubmittingFeedback} className="w-full">
                  {isSubmittingFeedback ? "Submitting..." : "Submit Rating"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {report.status === "Under Investigation" && (
          <div className="flex items-center justify-center gap-2 text-[11px] font-semibold text-orange-700 bg-orange-50 dark:bg-orange-500/10 dark:text-orange-300 border border-orange-200 dark:border-orange-500/30 rounded-lg px-3 py-2 w-full">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            Under Investigation — Pending admin review
          </div>
        )}

        {report.status === "Cancelled" && (
          <div className="flex items-center justify-center gap-2 text-[11px] font-semibold text-red-700 bg-red-50 dark:bg-red-500/10 dark:text-red-300 border border-red-200 dark:border-red-500/30 rounded-lg px-3 py-2 w-full">
            <Zap className="w-3.5 h-3.5 shrink-0" />
            Cancelled — Flag approved by admin
          </div>
        )}

        {userRole === "citizen" && report.status !== "work done" && report.status !== "feedback" && report.status !== "done" && report.status !== "Cancelled" && report.status !== "Under Investigation" && (
          <div className="flex items-center justify-center gap-2 text-[10px] text-muted-foreground/60 font-mono w-full text-center mt-1">
            <ShieldCheck className="w-3 h-3" />
            IMMUTABLE_LEDGER_SYNC_ACTIVE
          </div>
        )}

        {/* Whistleblow button — citizens only, available once admin has acted, not on closed statuses */}
        {userRole === "citizen" &&
          !["report Send", "report Received", "work done", "feedback", "done"].includes(report.status) && (
          hasFlagged ? (
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-orange-600 font-semibold bg-orange-50 border border-orange-200 rounded-lg px-3 py-2 w-full">
              <Flag className="w-3.5 h-3.5" />
              You have flagged this report
            </div>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="w-full border-orange-200 text-orange-600 hover:bg-orange-50 hover:border-orange-400 font-semibold text-xs gap-1.5"
              onClick={() => setIsWhistleblowOpen(true)}
              data-testid={`button-flag-${report.id}`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Flag as Suspicious
            </Button>
          )
        )}
      </CardFooter>
    </Card>
  );
}
