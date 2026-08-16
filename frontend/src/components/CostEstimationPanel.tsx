import { useState, useRef } from "react";
import { apiJson } from "@/lib/queryClient";
import { Report } from "@shared/schema";
import {
  Loader2, ImagePlus, X, CheckCircle2, AlertTriangle,
  Eye, Package, IndianRupee, ShieldAlert, Play,
  ChevronDown, ChevronUp, Wrench, Truck, CircleDot, BarChart3,
  ImageOff, WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";

// ─── Types ─────────────────────────────────────────────────────────────────────

type StepStatus = "waiting" | "running" | "done" | "skipped" | "error";

type ImageInput = { data: string; mimeType: "image/jpeg" | "image/png" | "image/webp" };

type VisionResult = {
  issue_type: string; severity: string;
  dimensions: Record<string, number | null>;
  water_leakage: boolean; road_material: string;
  visible_damage: string[]; confidence: number;
  raw_description: string;
};

type RepairComponent = {
  name: string; quantity: number; unit: string;
  category: "material" | "labor" | "equipment" | "transport";
  unit_cost?: number; total_cost?: number;
};

type ComponentResult = {
  components: RepairComponent[]; confidence: number; issue_summary: string;
};

type PricingResult = {
  material_cost: number; labor_cost: number; equipment_cost: number;
  transport_cost: number; overhead_cost: number; total: number;
  regional_multiplier: number; assumptions: string;
  components: RepairComponent[];
};

type AuditResult = {
  estimated_cost: number; claimed_cost: number | null; difference: number | null;
  fraud_probability: number; risk_level: string;
  anomalies: string[]; recommendations: string[];
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number) { return "₹" + n.toLocaleString("en-IN"); }

function riskColor(level: string) {
  if (level === "critical") return "bg-red-50 border-red-200 text-red-800 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-400";
  if (level === "high")     return "bg-orange-50 border-orange-200 text-orange-800 dark:bg-orange-500/10 dark:border-orange-500/30 dark:text-orange-400";
  if (level === "medium")   return "bg-yellow-50 border-yellow-200 text-yellow-800 dark:bg-yellow-500/10 dark:border-yellow-500/30 dark:text-yellow-400";
  return "bg-green-50 border-green-200 text-green-800 dark:bg-green-500/10 dark:border-green-500/30 dark:text-green-400";
}

function isQuotaError(msg: string) {
  return msg.toLowerCase().includes("quota") || msg.toLowerCase().includes("429") || msg.toLowerCase().includes("resource_exhausted");
}

const STEPS = [
  { icon: Eye,         label: "Image Analysis",       desc: "AI scans site photos for damage type, dimensions & severity" },
  { icon: Package,     label: "Material Catalogue",   desc: "Instant DB lookup — no API call, always fast"               },
  { icon: IndianRupee, label: "Cost Estimation",      desc: "Market pricing API (cached 5 min per issue type)"           },
] as const;

function StepRow({
  index, label, desc, icon: Icon, status, detail,
}: {
  index: number; label: string; desc: string;
  icon: React.ElementType; status: StepStatus; detail?: string;
}) {
  const isActive  = status === "running";
  const isDone    = status === "done" || status === "skipped";
  const isError   = status === "error";

  return (
    <div className={`flex items-start gap-3 p-3 rounded-lg transition-all duration-300 ${
      isActive  ? "bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-500/30" :
      isDone    ? "bg-muted/40 border border-transparent" :
      isError   ? "bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30" :
                  "border border-transparent opacity-50"
    }`}>
      <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold transition-colors ${
        isActive  ? "bg-violet-600 text-white" :
        isError   ? "bg-red-500 text-white" :
        isDone    ? "bg-green-500 text-white" :
                    "bg-muted text-muted-foreground"
      }`}>
        {isActive  ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> :
         isError   ? <AlertTriangle className="w-3.5 h-3.5" /> :
         isDone    ? (status === "skipped" ? "—" : <CheckCircle2 className="w-3.5 h-3.5" />) :
                     index + 1}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? "text-violet-600 dark:text-violet-400" : "text-muted-foreground"}`} />
          <span className={`text-sm font-semibold ${
            isActive ? "text-violet-700 dark:text-violet-400" :
            isDone   ? "text-foreground" :
            isError  ? "text-red-600 dark:text-red-400" :
                       "text-muted-foreground"
          }`}>
            {label}
          </span>
          {status === "skipped" && <span className="text-xs text-muted-foreground italic">(skipped)</span>}
        </div>
        <p className={`text-xs mt-0.5 break-words ${isError ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}`}>
          {detail || desc}
        </p>
      </div>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export function CostEstimationPanel({
  report,
  claimedCost,
  onEstimateReady,
}: {
  report: Report;
  claimedCost?: number;
  onEstimateReady?: (pricing: PricingResult) => void;
}) {
  // Count citizen-uploaded images (stored in report.images — fetched by backend)
  const citizenImageCount: number = (() => {
    try {
      const raw = (report as any).images;
      if (!raw) return 0;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.length : 0;
    } catch { return 0; }
  })();

  // Only track NEW images added by the admin in this session
  const [additionalImages, setAdditionalImages] = useState<ImageInput[]>([]);
  const [additionalPreviews, setAdditionalPreviews] = useState<string[]>([]);

  const [stepStatuses, setStepStatuses] = useState<StepStatus[]>(["waiting", "waiting", "waiting"]);
  const [stepDetails, setStepDetails]   = useState<(string | undefined)[]>([undefined, undefined, undefined]);
  const [isRunning, setIsRunning]       = useState(false);
  const [showComponents, setShowComponents] = useState(false);
  const [showVision, setShowVision]     = useState(false);

  const [visionResult,    setVisionResult]    = useState<VisionResult | null>(null);
  const [componentResult, setComponentResult] = useState<ComponentResult | null>(null);
  const [pricingResult,   setPricingResult]   = useState<PricingResult | null>(null);
  const [auditResult,     setAuditResult]     = useState<AuditResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalImageCount = citizenImageCount + additionalImages.length;

  function setStep(i: number, status: StepStatus, detail?: string) {
    setStepStatuses(prev => { const n = [...prev]; n[i] = status; return n; });
    setStepDetails(prev  => { const n = [...prev]; n[i] = detail;  return n; });
  }

  async function runAnalysis() {
    setIsRunning(true);
    setStepStatuses(["waiting", "waiting", "waiting"]);
    setStepDetails([undefined, undefined, undefined]);
    setVisionResult(null); setComponentResult(null);
    setPricingResult(null); setAuditResult(null);

    let currentStep = 0;
    try {
      // ── Step 1: Vision Analysis ────────────────────────────────────────────
      // Send reportId — backend fetches citizen images from DB.
      // Only send additionalImages (admin-added) if any.
      currentStep = 0;
      setStep(0, "running");
      let vision: VisionResult | null = null;

      const visionBody: any = { reportId: report.id };
      if (additionalImages.length > 0) visionBody.additionalImages = additionalImages;

      const r = await apiJson<{ result?: VisionResult; imageCount?: number; warning?: string }>(
        "/api/cost-estimation/step/vision",
        { method: "POST", body: JSON.stringify(visionBody) },
      );
      vision = r.result ?? null;

      if (vision) {
        setVisionResult(vision);
        const dims = vision.dimensions;
        const dimStr = dims.depth_cm
          ? ` · ${dims.depth_cm}cm deep${dims.width_cm ? ` × ${dims.width_cm}cm wide` : ""}`
          : "";
        setStep(0, "done", `${vision.issue_type.replace(/_/g, " ")}${dimStr} · ${vision.severity} severity · ${(vision.confidence * 100).toFixed(0)}% confidence`);
      } else if (r.imageCount === 0) {
        setStep(0, "skipped", "No site photos in report — using text-based analysis");
      } else if (r.warning) {
        // API call was made but failed (quota, network, etc.)
        const isQuota = isQuotaError(r.warning);
        setStep(0, "skipped", isQuota
          ? "⚠ API quota exceeded — vision skipped, using text fallback"
          : `Vision skipped: ${r.warning.slice(0, 120)}`
        );
      } else {
        setStep(0, "skipped", "Vision analysis skipped — continuing with text data");
      }

      // ── Step 2: Material Catalogue (DB lookup — instant) ───────────────────
      currentStep = 1;
      setStep(1, "running");
      const components = await apiJson<ComponentResult>(
        "/api/cost-estimation/step/components",
        { method: "POST", body: JSON.stringify({ reportId: report.id, vision }) },
      );
      setComponentResult(components);
      const summary = components.issue_summary || `${report.complaintType} repair`;
      setStep(1, "done", `${components.components?.length ?? 0} items from catalogue · ${summary}`);

      // ── Step 3: Pricing (cached 5 min) + Save ─────────────────────────────
      currentStep = 2;
      setStep(2, "running");
      const { pricing, audit } = await apiJson<{ pricing: PricingResult; audit: AuditResult; savedId: number }>(
        `/api/cost-estimation/step/pricing-and-save/${report.id}`,
        { method: "POST", body: JSON.stringify({ vision, components, claimedCost: claimedCost && claimedCost > 0 ? claimedCost : undefined }) },
      );
      setPricingResult(pricing);
      setAuditResult(audit);
      setStep(2, "done", `Total: ${fmt(pricing.total)} · Risk: ${audit.risk_level}`);

      onEstimateReady?.(pricing);
    } catch (err: any) {
      const msg = err?.message || "Request failed";
      const isQuota = isQuotaError(msg);
      setStep(currentStep, "error", isQuota
        ? "⚠ API quota exceeded (free tier limit) — try again later or upgrade API plan"
        : msg
      );
    } finally {
      setIsRunning(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = ev => {
        const dataUrl = ev.target?.result as string;
        const base64  = dataUrl.split(",")[1];
        setAdditionalImages(prev => [...prev, { data: base64, mimeType: file.type as any }]);
        setAdditionalPreviews(prev => [...prev, dataUrl]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  }

  function removeAdditionalImage(i: number) {
    setAdditionalImages(prev => prev.filter((_, j) => j !== i));
    setAdditionalPreviews(prev => prev.filter((_, j) => j !== i));
  }

  const isDone = stepStatuses.every(s => s === "done" || s === "skipped");
  const hasRun = pricingResult !== null;

  return (
    <div className="rounded-xl border overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b bg-violet-50 dark:bg-violet-500/10">
        <ShieldAlert className="w-4 h-4 text-violet-600 dark:text-violet-400" />
        <span className="text-sm font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
          AI Cost Analysis Pipeline
        </span>
        {hasRun && isDone && (
          <span className="ml-auto text-xs font-mono font-bold text-violet-700 dark:text-violet-400">
            {fmt(pricingResult!.total)}
          </span>
        )}
      </div>

      <div className="p-4 space-y-4">

        {/* Image Section */}
        {!hasRun && (
          <div className="space-y-2">
            {/* Citizen pre-loaded images badge */}
            {citizenImageCount > 0 && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-500/20">
                <Eye className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 flex-shrink-0" />
                <span className="text-xs text-violet-700 dark:text-violet-400 font-medium">
                  {citizenImageCount} citizen-uploaded photo{citizenImageCount > 1 ? "s" : ""} ready for analysis
                </span>
              </div>
            )}

            {/* Admin-added additional images */}
            {additionalPreviews.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {additionalPreviews.map((src, i) => (
                  <div key={i} className="relative w-14 h-14 rounded-lg overflow-hidden border group">
                    <img src={src} className="w-full h-full object-cover" alt="" />
                    <button
                      type="button"
                      onClick={() => removeAdditionalImage(i)}
                      className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity"
                      data-testid={`button-remove-extra-img-${i}`}
                    >
                      <X className="w-4 h-4 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add additional images button */}
            {additionalPreviews.length < 3 && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border-2 border-dashed border-muted-foreground/25 text-muted-foreground hover:border-violet-400 hover:bg-violet-50 dark:hover:bg-violet-500/10 hover:text-violet-600 dark:hover:text-violet-400 transition-colors text-xs"
                data-testid="button-upload-extra-images"
              >
                <ImagePlus className="w-4 h-4 flex-shrink-0" />
                {citizenImageCount > 0
                  ? "Add additional site photos (optional)"
                  : "Upload site photos for visual analysis (optional — JPEG / PNG / WebP)"}
              </button>
            )}

            {citizenImageCount === 0 && additionalPreviews.length === 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/40 text-xs text-muted-foreground">
                <ImageOff className="w-3.5 h-3.5 flex-shrink-0" />
                No photos in this report — analysis will use text description only
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={handleFileChange}
              data-testid="input-image-upload"
            />
          </div>
        )}

        {/* 3-Step Progress */}
        <div className="space-y-2">
          {STEPS.map((step, i) => (
            <StepRow
              key={i}
              index={i}
              icon={step.icon}
              label={step.label}
              desc={step.desc}
              status={stepStatuses[i]}
              detail={stepDetails[i]}
            />
          ))}
        </div>

        {/* Run Button */}
        {!hasRun && (
          <Button
            type="button"
            variant="outline"
            className="w-full border-violet-300 text-violet-700 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-500/10 font-semibold"
            onClick={runAnalysis}
            disabled={isRunning}
            data-testid="button-run-pipeline"
          >
            {isRunning ? (
              <><Loader2 className="w-4 h-4 animate-spin mr-2" />Running Analysis…</>
            ) : (
              <><Play className="w-4 h-4 mr-2" />
                {totalImageCount > 0
                  ? `Start Analysis (${totalImageCount} image${totalImageCount > 1 ? "s" : ""})`
                  : "Start Analysis (text-based)"}
              </>
            )}
          </Button>
        )}

        {/* Results */}
        {hasRun && pricingResult && auditResult && (
          <div className="space-y-3">

            {/* Vision Summary */}
            {visionResult && (
              <button
                type="button"
                onClick={() => setShowVision(v => !v)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50 text-xs font-medium hover:bg-muted transition-colors text-left"
                data-testid="button-toggle-vision"
              >
                <Eye className="w-3.5 h-3.5 text-violet-600 flex-shrink-0" />
                <span className="capitalize">{visionResult.issue_type.replace(/_/g, " ")}</span>
                <span className="text-muted-foreground ml-1">— {visionResult.raw_description.slice(0, 60)}…</span>
                {showVision ? <ChevronUp className="w-3 h-3 ml-auto" /> : <ChevronDown className="w-3 h-3 ml-auto" />}
              </button>
            )}
            {showVision && visionResult && (
              <div className="px-3 py-2 rounded-lg border text-xs space-y-1.5">
                <p className="italic text-muted-foreground">"{visionResult.raw_description}"</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  <span className="text-muted-foreground">Severity</span>
                  <span className="font-medium capitalize">{visionResult.severity}</span>
                  <span className="text-muted-foreground">Material</span>
                  <span className="font-medium capitalize">{visionResult.road_material}</span>
                  <span className="text-muted-foreground">Water Leak</span>
                  <span className={`font-medium ${visionResult.water_leakage ? "text-red-600" : "text-green-600"}`}>
                    {visionResult.water_leakage ? "Yes" : "No"}
                  </span>
                  {visionResult.visible_damage?.length > 0 && (
                    <>
                      <span className="text-muted-foreground">Damage</span>
                      <span className="font-medium">{visionResult.visible_damage.join(", ")}</span>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Pricing Grid */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { l: "Material",  v: pricingResult.material_cost,  I: Package },
                { l: "Labour",    v: pricingResult.labor_cost,     I: CircleDot },
                { l: "Equipment", v: pricingResult.equipment_cost, I: Wrench },
                { l: "Transport", v: pricingResult.transport_cost, I: Truck },
              ].map(({ l, v, I }) => (
                <div key={l} className="rounded-lg border bg-muted/30 p-2.5">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                    <I className="w-3 h-3" /> {l}
                  </div>
                  <div className="font-mono font-bold text-sm">{fmt(v)}</div>
                </div>
              ))}
            </div>

            {/* Total */}
            <div className="flex items-center justify-between rounded-lg border border-violet-200 dark:border-violet-500/30 bg-violet-50 dark:bg-violet-500/10 px-4 py-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-violet-700 dark:text-violet-400">
                <BarChart3 className="w-4 h-4" /> Total Estimate
              </div>
              <div className="font-mono font-bold text-lg text-violet-700 dark:text-violet-400" data-testid="pipeline-total">
                {fmt(pricingResult.total)}
              </div>
            </div>

            {/* Component Breakdown */}
            {pricingResult.components?.length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowComponents(v => !v)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
                  data-testid="button-toggle-components"
                >
                  {showComponents ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  {showComponents ? "Hide" : "View"} {pricingResult.components.length} repair components
                </button>
                {showComponents && (
                  <div className="mt-2 rounded-lg border text-xs overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-muted text-muted-foreground">
                        <tr>
                          <th className="text-left px-3 py-2 font-semibold">Component</th>
                          <th className="text-right px-3 py-2 font-semibold">Qty</th>
                          <th className="text-right px-3 py-2 font-semibold">Cost</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pricingResult.components.map((c, i) => (
                          <tr key={i} className="border-t">
                            <td className="px-3 py-1.5 font-medium">{c.name}</td>
                            <td className="px-3 py-1.5 text-right text-muted-foreground font-mono">{c.quantity} {c.unit}</td>
                            <td className="px-3 py-1.5 text-right font-mono">{fmt(c.total_cost ?? 0)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Fraud / Audit */}
            <div className={`rounded-lg border p-3 space-y-2 ${riskColor(auditResult.risk_level)}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <ShieldAlert className="w-4 h-4" /> Fraud Risk
                </div>
                <div className="flex items-center gap-2 text-xs font-mono font-bold">
                  <span className="uppercase tracking-wider">{auditResult.risk_level}</span>
                  <span className="opacity-75">{(auditResult.fraud_probability * 100).toFixed(0)}%</span>
                </div>
              </div>

              {auditResult.claimed_cost && auditResult.claimed_cost > 0 && (
                <div className="text-xs grid grid-cols-2 gap-x-4 gap-y-0.5">
                  <span className="opacity-75">AI Estimate</span>
                  <span className="font-mono font-bold">{fmt(auditResult.estimated_cost)}</span>
                  <span className="opacity-75">Claimed</span>
                  <span className="font-mono font-bold">{fmt(auditResult.claimed_cost)}</span>
                  {auditResult.difference !== null && (
                    <>
                      <span className="opacity-75">Difference</span>
                      <span className={`font-mono font-bold ${auditResult.difference > 0 ? "text-red-600 dark:text-red-400" : ""}`}>
                        {auditResult.difference > 0 ? "+" : ""}{fmt(auditResult.difference)}
                      </span>
                    </>
                  )}
                </div>
              )}

              {auditResult.anomalies.length > 0 && (
                <ul className="text-xs space-y-0.5">
                  {auditResult.anomalies.map((a, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />{a}
                    </li>
                  ))}
                </ul>
              )}

              {auditResult.recommendations.length > 0 && (
                <ul className="text-xs space-y-0.5 border-t border-current/20 pt-2">
                  {auditResult.recommendations.map((r, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3 h-3 mt-0.5 flex-shrink-0" />{r}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {pricingResult.assumptions && (
              <p className="text-xs text-muted-foreground italic px-1">{pricingResult.assumptions}</p>
            )}

            {/* Re-run */}
            <button
              type="button"
              onClick={() => {
                setStepStatuses(["waiting", "waiting", "waiting"]);
                setStepDetails([undefined, undefined, undefined]);
                setPricingResult(null); setAuditResult(null);
                setVisionResult(null); setComponentResult(null);
              }}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
              data-testid="button-rerun-pipeline"
            >
              Re-run analysis
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
