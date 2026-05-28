// ─── Vision Analysis ──────────────────────────────────────────────────────────

export type VisionDimensions = {
  length_cm?: number;
  width_cm?: number;
  depth_cm?: number;
  area_sqm?: number;
};

export type VisionAnalysisResult = {
  issue_type: string;
  severity: "low" | "medium" | "high" | "critical";
  dimensions: VisionDimensions;
  water_leakage: boolean;
  road_material: string;
  visible_damage: string[];
  confidence: number;
  raw_description: string;
};

// ─── Component Extraction ─────────────────────────────────────────────────────

export type RepairComponent = {
  name: string;
  quantity: number;
  unit: string;
  unit_cost?: number;
  total_cost?: number;
  category: "material" | "labor" | "equipment" | "transport";
};

export type ComponentExtractionResult = {
  components: RepairComponent[];
  confidence: number;
  issue_summary: string;
};

// ─── Pricing Engine ───────────────────────────────────────────────────────────

export type PricingBreakdown = {
  material_cost: number;
  labor_cost: number;
  equipment_cost: number;
  transport_cost: number;
  overhead_cost: number;
  total: number;
  regional_multiplier: number;
  components: (RepairComponent & { unit_cost: number; total_cost: number })[];
  assumptions: string;
};

// ─── Fraud / Audit ────────────────────────────────────────────────────────────

export type AuditResult = {
  estimated_cost: number;
  claimed_cost: number | null;
  difference: number | null;
  fraud_probability: number;
  risk_level: "low" | "medium" | "high" | "critical";
  anomalies: string[];
  recommendations: string[];
};

// ─── Full Pipeline Result ─────────────────────────────────────────────────────

export type CostEstimationPipelineResult = {
  reportId: number;
  source: "text" | "vision";
  vision: VisionAnalysisResult | null;
  components: ComponentExtractionResult;
  pricing: PricingBreakdown;
  audit: AuditResult;
  savedId: number;
};

// ─── Request types ────────────────────────────────────────────────────────────

export type ImageInput = {
  data: string;       // base64 encoded
  mimeType: "image/jpeg" | "image/png" | "image/webp";
};

export type RunPipelineRequest = {
  images?: ImageInput[];
  claimedCost?: number;
};
