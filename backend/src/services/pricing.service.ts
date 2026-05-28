import { GoogleGenAI } from "@google/genai";
import type { ComponentExtractionResult, PricingBreakdown } from "../types/cost-estimation.types";
import { log } from "../utils/logger.util";

function getClient(): GoogleGenAI {
  return new GoogleGenAI({ apiKey: process.env.COST_ESTIMATOR_API });
}

// Simple in-process cache: key = SHA of components JSON, value = PricingBreakdown
const pricingCache = new Map<string, { data: PricingBreakdown; at: number }>();
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

function cacheKey(components: ComponentExtractionResult, area: string): string {
  return `${area}::${JSON.stringify(components.components)}`;
}

export async function calculatePricing(
  extraction: ComponentExtractionResult,
  area: string,
): Promise<PricingBreakdown> {
  const key = cacheKey(extraction, area);
  const cached = pricingCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    log(`[pricing] Cache hit for ${area}`);
    return cached.data;
  }

  const client = getClient();
  log(`[pricing] Fetching prices for ${extraction.components.length} components in ${area}`);

  const prompt = `You are a government procurement pricing analyst for India.

Calculate realistic current market pricing for these repair components.

Location Context: ${area}
Components Required:
${JSON.stringify(extraction.components, null, 2)}

Provide pricing and calculate total cost breakdown in Indian Rupees (₹).

Return ONLY valid JSON:
{
  "material_cost": <integer>,
  "labor_cost": <integer>,
  "equipment_cost": <integer>,
  "transport_cost": <integer>,
  "overhead_cost": <integer>,
  "total": <integer>,
  "regional_multiplier": <1.0 to 1.5, based on city tier>,
  "components": [
    { "name": "<same name as input>", "quantity": <number>, "unit": "<same unit>", "category": "<same category>", "unit_cost": <integer>, "total_cost": <integer> }
  ],
  "assumptions": "<one-line note on pricing basis, e.g. Q1 2025 Delhi market rates>"
}

Rules:
- Use 2025 Indian market rates (consider city tier — metro vs tier-2)
- material_cost = sum of all material component total_costs
- labor_cost = sum of all labor component total_costs
- equipment_cost = sum of all equipment component total_costs  
- transport_cost = sum of all transport component total_costs
- overhead_cost = 5% of (material + labor + equipment)
- total = all five costs combined
- Return ONLY valid JSON, no markdown`;

  const response = await client.models.generateContent({ model: "gemini-2.5-flash", contents: prompt });
  const raw = (response.text || "{}").replace(/```json|```/g, "").trim();
  const pricing = JSON.parse(raw) as PricingBreakdown;

  log(`[pricing] Total: ₹${pricing.total} (material=${pricing.material_cost}, labor=${pricing.labor_cost})`);
  pricingCache.set(key, { data: pricing, at: Date.now() });
  return pricing;
}

export function buildAuditInsight(estimatedCost: number, claimedCost: number | null) {
  if (claimedCost === null || claimedCost <= 0) {
    return {
      estimated_cost: estimatedCost,
      claimed_cost: null,
      difference: null,
      fraud_probability: 0,
      risk_level: "low" as const,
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
    fraud_probability = 0.92;
    risk_level = "critical";
    anomalies.push(`Claimed cost is ${inflationPct.toFixed(0)}% above AI estimate — extreme inflation`);
    recommendations.push("Escalate to anti-corruption cell immediately");
    recommendations.push("Require third-party audit before fund release");
  } else if (inflationPct > 50) {
    fraud_probability = 0.78;
    risk_level = "high";
    anomalies.push(`Claimed cost is ${inflationPct.toFixed(0)}% above estimate — significant inflation`);
    recommendations.push("Request detailed cost justification from contractor");
    recommendations.push("Flag for senior admin review");
  } else if (inflationPct > 20) {
    fraud_probability = 0.45;
    risk_level = "medium";
    anomalies.push(`Claimed cost is ${inflationPct.toFixed(0)}% above estimate — moderate inflation`);
    recommendations.push("Review contractor's material cost breakdown");
  } else if (inflationPct > 10) {
    fraud_probability = 0.18;
    risk_level = "low";
    anomalies.push(`Claimed cost is ${inflationPct.toFixed(0)}% above estimate — within acceptable range`);
  } else if (inflationPct < -20) {
    fraud_probability = 0.35;
    risk_level = "medium";
    anomalies.push("Claimed cost is suspiciously low — may indicate quality compromise");
    recommendations.push("Verify material quality specifications before approval");
  }

  if (recommendations.length === 0) {
    recommendations.push("Cost appears reasonable — standard review sufficient");
  }

  return {
    estimated_cost: estimatedCost,
    claimed_cost: claimedCost,
    difference,
    fraud_probability,
    risk_level,
    anomalies,
    recommendations,
  };
}
