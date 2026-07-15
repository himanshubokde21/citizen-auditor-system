import type { ComponentExtractionResult, PricingBreakdown, RepairComponent } from "../types/cost-estimation.types";
import { log } from "../utils/logger.util";

// ─── 5-minute cache keyed by complaintType::severity ─────────────────────────

type CacheEntry = { data: PricingBreakdown; at: number };
const pricingCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function cacheKey(complaintType: string, severity: string): string {
  return `${complaintType.toLowerCase().trim()}::${severity}`;
}

function getCached(key: string): PricingBreakdown | null {
  const entry = pricingCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > CACHE_TTL_MS) { pricingCache.delete(key); return null; }
  return entry.data;
}

// ─── Pricing API call ─────────────────────────────────────────────────────────

async function callPricingAPI(components: RepairComponent[], area: string): Promise<string> {
  const apiKey = process.env.COST_ESTIMATOR_API;
  if (!apiKey) throw new Error("COST_ESTIMATOR_API key not set");

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

  const prompt = `You are a government procurement pricing analyst for India.

Calculate 2025 market pricing for these repair components. Location: ${area}

Components:
${JSON.stringify(components, null, 2)}

Return ONLY valid JSON, no markdown:
{
  "material_cost": <integer>,
  "labor_cost": <integer>,
  "equipment_cost": <integer>,
  "transport_cost": <integer>,
  "overhead_cost": <integer>,
  "total": <integer>,
  "regional_multiplier": <1.0 to 1.5>,
  "components": [
    { "name": "<same name>", "quantity": <number>, "unit": "<same unit>", "category": "<same category>", "unit_cost": <integer>, "total_cost": <integer> }
  ],
  "assumptions": "<one-line note on pricing basis>"
}

Rules:
- Use 2025 Indian market rates, consider metro vs tier-2 city
- overhead_cost = 5% of (material + labor + equipment)
- total = material + labor + equipment + transport + overhead
- Return ONLY the JSON object`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 2048 },
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!res.ok) throw new Error(`Pricing API error ${res.status}: ${await res.text()}`);
  const json = await res.json() as any;
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty response from Pricing API");
  return text;
}

// ─── Formula-based fallback (used when API quota is exhausted) ────────────────

const UNIT_RATES: Record<string, number> = {
  kg: 85, sqm: 1200, hours: 650, units: 950, litre: 120, trips: 2200,
};

const SEVERITY_MULTIPLIER: Record<string, number> = {
  low: 0.7, medium: 1.0, high: 1.4, critical: 1.9,
};

function formulaPricing(
  extraction: ComponentExtractionResult,
  severity: string,
): PricingBreakdown {
  const mult = SEVERITY_MULTIPLIER[severity] ?? 1.0;
  let material_cost = 0, labor_cost = 0, equipment_cost = 0, transport_cost = 0;

  const pricedComponents = extraction.components.map(c => {
    const unitRate = UNIT_RATES[c.unit] ?? 500;
    const unit_cost = Math.round(unitRate * mult);
    const total_cost = Math.round(unit_cost * c.quantity);
    if (c.category === "material")  material_cost  += total_cost;
    if (c.category === "labor")     labor_cost     += total_cost;
    if (c.category === "equipment") equipment_cost += total_cost;
    if (c.category === "transport") transport_cost += total_cost;
    return { ...c, unit_cost, total_cost };
  });

  const overhead_cost = Math.round((material_cost + labor_cost + equipment_cost) * 0.05);
  const total = material_cost + labor_cost + equipment_cost + transport_cost + overhead_cost;

  return {
    material_cost, labor_cost, equipment_cost, transport_cost, overhead_cost,
    total, regional_multiplier: mult,
    components: pricedComponents,
    assumptions: "Formula-based estimate using standard Indian market rates (API quota exhausted)",
  };
}

// ─── Main entry point ─────────────────────────────────────────────────────────

export async function calculatePricing(
  extraction: ComponentExtractionResult,
  area: string,
  complaintType: string,
  severity: string,
): Promise<PricingBreakdown> {
  const key = cacheKey(complaintType, severity);
  const cached = getCached(key);

  if (cached) {
    log(`[pricing] Cache HIT for ${key} — skipping API call`);
    return { ...cached, components: extraction.components.map(c => ({ ...c, unit_cost: 0, total_cost: 0 })) };
  }

  log(`[pricing] Cache MISS for ${key} — calling API`);
  try {
    const raw = await callPricingAPI(extraction.components, area);
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const pricing = JSON.parse(cleaned) as PricingBreakdown;
    log(`[pricing] API total: ₹${pricing.total} (mat=${pricing.material_cost} lab=${pricing.labor_cost})`);
    pricingCache.set(key, { data: pricing, at: Date.now() });
    return pricing;
  } catch (err: any) {
    log(`[pricing] API failed (${err.message.slice(0, 60)}) — using formula fallback`);
    const fallback = formulaPricing(extraction, severity);
    log(`[pricing] Formula total: ₹${fallback.total}`);
    pricingCache.set(key, { data: fallback, at: Date.now() });
    return fallback;
  }
}

// ─── Fraud / Audit ────────────────────────────────────────────────────────────

export function buildAuditInsight(estimatedCost: number, claimedCost: number | null) {
  if (claimedCost === null || claimedCost <= 0) {
    return {
      estimated_cost: estimatedCost, claimed_cost: null, difference: null,
      fraud_probability: 0, risk_level: "low" as const,
      anomalies: [],
      recommendations: ["No claimed cost provided — submit for comparison after contractor selection."],
    };
  }

  const difference = claimedCost - estimatedCost;
  const inflationPct = (difference / estimatedCost) * 100;
  let fraud_probability = 0;
  let risk_level: "low" | "medium" | "high" | "critical" = "low";
  const anomalies: string[] = [];
  const recommendations: string[] = [];

  if (inflationPct > 100) {
    fraud_probability = 0.92; risk_level = "critical";
    anomalies.push(`Claimed cost is ${inflationPct.toFixed(0)}% above AI estimate — extreme inflation`);
    recommendations.push("Escalate to anti-corruption cell immediately");
    recommendations.push("Require third-party audit before fund release");
  } else if (inflationPct > 50) {
    fraud_probability = 0.78; risk_level = "high";
    anomalies.push(`Claimed cost is ${inflationPct.toFixed(0)}% above estimate — significant inflation`);
    recommendations.push("Request detailed cost justification from contractor");
    recommendations.push("Flag for senior admin review");
  } else if (inflationPct > 20) {
    fraud_probability = 0.45; risk_level = "medium";
    anomalies.push(`Claimed cost is ${inflationPct.toFixed(0)}% above estimate — moderate inflation`);
    recommendations.push("Review contractor's material cost breakdown");
  } else if (inflationPct > 10) {
    fraud_probability = 0.18; risk_level = "low";
    anomalies.push(`Claimed cost is ${inflationPct.toFixed(0)}% above estimate — within acceptable range`);
  } else if (inflationPct < -20) {
    fraud_probability = 0.35; risk_level = "medium";
    anomalies.push("Claimed cost is suspiciously low — may indicate quality compromise");
    recommendations.push("Verify material quality specifications before approval");
  }

  if (recommendations.length === 0) recommendations.push("Cost appears reasonable — standard review sufficient");

  return { estimated_cost: estimatedCost, claimed_cost: claimedCost, difference, fraud_probability, risk_level, anomalies, recommendations };
}
