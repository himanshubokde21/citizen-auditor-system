import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Report } from "@shared/schema";
import {
  Loader2, ScanSearch, ImagePlus, X, CheckCircle2, AlertTriangle,
  ShieldAlert, Wrench, Package, Truck, ChevronDown, ChevronUp,
  Eye, Cpu, IndianRupee, BarChart3, CircleDot
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

// ─── Types ────────────────────────────────────────────────────────────────────

type VisionResult = {
  issue_type: string; severity: string; dimensions: Record<string, number | null>;
  water_leakage: boolean; road_material: string; visible_damage: string[];
  confidence: number; raw_description: string;
};

type RepairComponent = {
  name: string; quantity: number; unit: string;
  category: "material" | "labor" | "equipment" | "transport";
  unit_cost?: number; total_cost?: number;
};

type PricingBreakdown = {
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

type PipelineResult = {
  reportId: number; source: "text" | "vision";
  vision: VisionResult | null;
  components: { components: RepairComponent[]; confidence: number; issue_summary: string };
  pricing: PricingBreakdown;
  audit: AuditResult;
  savedId: number;
};

type ImageInput = { data: string; mimeType: "image/jpeg" | "image/png" | "image/webp" };

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number) { return "₹" + n.toLocaleString("en-IN"); }

function riskColor(level: string) {
  switch (level) {
    case "critical": return "bg-red-100 text-red-800 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/25";
    case "high":     return "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/25";
    case "medium":   return "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-500/10 dark:text-yellow-400 dark:border-yellow-500/25";
    default:         return "bg-green-100 text-green-800 border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/25";
  }
}

function categoryIcon(cat: string) {
  switch (cat) {
    case "material":  return <Package className="w-3 h-3" />;
    case "equipment": return <Wrench className="w-3 h-3" />;
    case "transport": return <Truck className="w-3 h-3" />;
    default:          return <CircleDot className="w-3 h-3" />;
  }
}

function severityColor(s: string) {
  switch (s) {
    case "critical": return "text-red-600 dark:text-red-400";
    case "high":     return "text-orange-600 dark:text-orange-400";
    case "medium":   return "text-yellow-600 dark:text-yellow-400";
    default:         return "text-green-600 dark:text-green-400";
  }
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function CostEstimationPanel({
  report,
  claimedCost,
}: {
  report: Report;
  claimedCost?: number;
}) {
  // Pre-load citizen-uploaded images if available
  const citizenImages: ImageInput[] = (() => {
    try {
      const raw = (report as any).images;
      if (!raw) return [];
      const parsed = JSON.parse(raw) as ImageInput[];
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  })();

  const citizenPreviews = citizenImages.map(img => `data:${img.mimeType};base64,${img.data}`);

  const [images, setImages] = useState<ImageInput[]>(citizenImages);
  const [previews, setPreviews] = useState<string[]>(citizenPreviews);
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [showComponents, setShowComponents] = useState(false);
  const [showVision, setShowVision] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { mutate: runPipeline, isPending } = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `/api/cost-estimation/pipeline/${report.id}`, {
        images: images.length > 0 ? images : undefined,
        claimedCost: claimedCost && claimedCost > 0 ? claimedCost : undefined,
      }) as PipelineResult;
    },
    onSuccess: (data) => setResult(data as PipelineResult),
  });

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target?.result as string;
        const base64 = dataUrl.split(",")[1];
        const mimeType = file.type as ImageInput["mimeType"];
        setImages(prev => [...prev, { data: base64, mimeType }]);
        setPreviews(prev => [...prev, dataUrl]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  }

  function removeImage(idx: number) {
    setImages(prev => prev.filter((_, i) => i !== idx));
    setPreviews(prev => prev.filter((_, i) => i !== idx));
  }

  const audit = result?.audit;
  const pricing = result?.pricing;

  return (
    <div className="rounded-xl border bg-muted/40 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b bg-violet-50 dark:bg-violet-500/10">
        <ScanSearch className="w-4 h-4 text-violet-600 dark:text-violet-400" />
        <span className="text-sm font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
          Vision Cost Pipeline
        </span>
        {result && (
          <Badge variant="outline" className="ml-auto text-xs border-violet-300 text-violet-700 dark:text-violet-400">
            {result.source === "vision" ? "Image Analysis" : "Text Analysis"}
          </Badge>
        )}
      </div>

      <div className="p-4 space-y-4">

        {/* Image Upload */}
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Upload site photos for vision-enhanced cost analysis, or run without images for text-based estimation.
          </p>

          {previews.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {previews.map((src, i) => (
                <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border group">
                  <img src={src} alt={`upload-${i}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity"
                    data-testid={`button-remove-image-${i}`}
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-16 h-16 rounded-lg border-2 border-dashed border-muted-foreground/30 flex items-center justify-center hover:border-violet-400 hover:bg-violet-50 dark:hover:bg-violet-500/10 transition-colors"
                data-testid="button-add-more-images"
              >
                <ImagePlus className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          )}

          {previews.length === 0 && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center gap-2 px-4 py-3 rounded-lg border-2 border-dashed border-muted-foreground/30 text-muted-foreground hover:border-violet-400 hover:bg-violet-50 dark:hover:bg-violet-500/10 hover:text-violet-600 dark:hover:text-violet-400 transition-colors text-sm"
              data-testid="button-upload-images"
            >
              <ImagePlus className="w-4 h-4 flex-shrink-0" />
              Add site photos (optional) — JPEG, PNG, or WebP
            </button>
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

        {/* Run Button */}
        {!result && (
          <Button
            type="button"
            variant="outline"
            className="w-full border-violet-300 text-violet-700 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-500/10 font-semibold"
            onClick={() => runPipeline()}
            disabled={isPending}
            data-testid="button-run-pipeline"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Running AI Pipeline…
              </>
            ) : (
              <>
                <Cpu className="w-4 h-4 mr-2" />
                {images.length > 0
                  ? `Run Vision Analysis (${images.length} image${images.length > 1 ? "s" : ""})`
                  : "Run Text-Based Estimation"}
              </>
            )}
          </Button>
        )}

        {/* Loading Steps */}
        {isPending && (
          <div className="space-y-2">
            {[
              { icon: Eye,       label: images.length > 0 ? "Vision analysis…" : "Skipping vision (no images)" },
              { icon: Package,   label: "Extracting repair components…" },
              { icon: IndianRupee, label: "Fetching market prices…" },
              { icon: ShieldAlert, label: "Running fraud audit…" },
            ].map((step, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground animate-pulse">
                <step.icon className="w-3.5 h-3.5 text-violet-500" />
                {step.label}
              </div>
            ))}
          </div>
        )}

        {/* Results */}
        {result && !isPending && (
          <div className="space-y-4">

            {/* Vision Analysis (collapsible) */}
            {result.vision && (
              <div className="rounded-lg border overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowVision(v => !v)}
                  className="w-full flex items-center gap-2 px-3 py-2 bg-muted/60 text-xs font-semibold hover:bg-muted transition-colors"
                  data-testid="button-toggle-vision"
                >
                  <Eye className="w-3.5 h-3.5 text-violet-600" />
                  Vision Analysis
                  <span className={`ml-1 font-normal ${severityColor(result.vision.severity)}`}>
                    — {result.vision.issue_type} ({result.vision.severity})
                  </span>
                  <span className="ml-auto text-muted-foreground">
                    {(result.vision.confidence * 100).toFixed(0)}% confidence
                    {showVision ? <ChevronUp className="w-3 h-3 inline ml-1" /> : <ChevronDown className="w-3 h-3 inline ml-1" />}
                  </span>
                </button>
                {showVision && (
                  <div className="px-3 py-3 text-xs space-y-2">
                    <p className="text-muted-foreground italic">"{result.vision.raw_description}"</p>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                      <span className="text-muted-foreground">Material</span>
                      <span className="font-medium capitalize">{result.vision.road_material}</span>
                      <span className="text-muted-foreground">Water Leakage</span>
                      <span className={`font-medium ${result.vision.water_leakage ? "text-red-600" : "text-green-600"}`}>
                        {result.vision.water_leakage ? "Yes" : "No"}
                      </span>
                      {result.vision.dimensions?.length_cm && (
                        <>
                          <span className="text-muted-foreground">Dimensions</span>
                          <span className="font-medium font-mono">
                            {result.vision.dimensions.length_cm}×{result.vision.dimensions.width_cm}
                            {result.vision.dimensions.depth_cm ? `×${result.vision.dimensions.depth_cm}` : ""} cm
                          </span>
                        </>
                      )}
                    </div>
                    {result.vision.visible_damage.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {result.vision.visible_damage.map((d, i) => (
                          <span key={i} className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{d}</span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Issue summary */}
            {result.components.issue_summary && (
              <p className="text-xs text-muted-foreground italic px-1">
                {result.components.issue_summary}
              </p>
            )}

            {/* Pricing Grid */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Material",  value: pricing!.material_cost,  icon: Package },
                { label: "Labour",    value: pricing!.labor_cost,     icon: CircleDot },
                { label: "Equipment", value: pricing!.equipment_cost, icon: Wrench },
                { label: "Transport", value: pricing!.transport_cost, icon: Truck },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="rounded-lg border bg-background p-2.5 text-center">
                  <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground mb-1 font-semibold uppercase tracking-wider">
                    <Icon className="w-3 h-3" /> {label}
                  </div>
                  <div className="font-mono font-bold text-sm text-foreground">{fmt(value)}</div>
                </div>
              ))}
            </div>

            {/* Total */}
            <div className="flex items-center justify-between rounded-lg border border-violet-200 dark:border-violet-500/30 bg-violet-50 dark:bg-violet-500/10 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-bold text-violet-700 dark:text-violet-400">
                <BarChart3 className="w-4 h-4" />
                Total Pipeline Estimate
              </div>
              <div className="font-mono font-bold text-lg text-violet-700 dark:text-violet-400" data-testid="pipeline-total">
                {fmt(pricing!.total)}
              </div>
            </div>

            {/* Component Breakdown */}
            {result.components.components.length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowComponents(v => !v)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
                  data-testid="button-toggle-components"
                >
                  {showComponents ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  {showComponents ? "Hide" : "View"} {result.components.components.length} repair components
                </button>
                {showComponents && (
                  <div className="mt-2 rounded-lg border overflow-hidden text-xs">
                    <table className="w-full">
                      <thead className="bg-muted text-muted-foreground">
                        <tr>
                          <th className="text-left px-3 py-2 font-semibold">Component</th>
                          <th className="text-center px-2 py-2 font-semibold">Type</th>
                          <th className="text-right px-3 py-2 font-semibold">Qty</th>
                          <th className="text-right px-3 py-2 font-semibold">Cost</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pricing!.components.map((c, i) => (
                          <tr key={i} className="border-t">
                            <td className="px-3 py-1.5 font-medium">{c.name}</td>
                            <td className="px-2 py-1.5 text-center">
                              <span className="inline-flex items-center gap-1 text-muted-foreground">
                                {categoryIcon(c.category)}
                              </span>
                            </td>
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
            {audit && (
              <div className={`rounded-lg border p-3 space-y-2 ${riskColor(audit.risk_level)}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <ShieldAlert className="w-4 h-4" />
                    Fraud Risk Assessment
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider">
                      {audit.risk_level}
                    </span>
                    <span className="text-xs font-mono">
                      {(audit.fraud_probability * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>

                {audit.claimed_cost !== null && audit.claimed_cost > 0 && (
                  <div className="text-xs grid grid-cols-2 gap-x-4 gap-y-0.5 pt-1">
                    <span className="opacity-75">Estimated</span>
                    <span className="font-mono font-bold">{fmt(audit.estimated_cost)}</span>
                    <span className="opacity-75">Claimed</span>
                    <span className="font-mono font-bold">{fmt(audit.claimed_cost)}</span>
                    {audit.difference !== null && (
                      <>
                        <span className="opacity-75">Difference</span>
                        <span className={`font-mono font-bold ${audit.difference > 0 ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"}`}>
                          {audit.difference > 0 ? "+" : ""}{fmt(audit.difference)}
                        </span>
                      </>
                    )}
                  </div>
                )}

                {audit.anomalies.length > 0 && (
                  <ul className="text-xs space-y-0.5">
                    {audit.anomalies.map((a, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                        {a}
                      </li>
                    ))}
                  </ul>
                )}

                {audit.recommendations.length > 0 && (
                  <ul className="text-xs space-y-0.5 border-t border-current/20 pt-2">
                    {audit.recommendations.map((r, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3 h-3 mt-0.5 flex-shrink-0" />
                        {r}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Pricing assumptions */}
            {pricing?.assumptions && (
              <p className="text-xs text-muted-foreground px-1 italic">{pricing.assumptions}</p>
            )}

            {/* Re-run button */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full text-xs text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-500/10"
              onClick={() => { setResult(null); }}
              data-testid="button-rerun-pipeline"
            >
              Run Again
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
