import { extractComponents } from "./component-extraction.service";
import { buildAuditInsight, calculatePricing } from "./pricing.service";
import { getLatestCostEstimation, saveCostEstimation } from "./storage/cost-estimations.storage";
import { storage } from "./storage.service";
import type { PricingBreakdown } from "../types/cost-estimation.types";

export async function ensureReportCostEstimation(reportId: string): Promise<PricingBreakdown> {
  const existing = await getLatestCostEstimation(reportId);
  if (existing) {
    return {
      material_cost: Number(existing.materialCost),
      labor_cost: Number(existing.labourCost),
      equipment_cost: Number(existing.equipmentCost),
      transport_cost: Number(existing.transportCost),
      overhead_cost: Number(existing.miscellaneousCost),
      total: Number(existing.estimatedCost),
      regional_multiplier: 1,
      assumptions: `Existing ${existing.modelVersion} estimate loaded from database`,
      components: [],
    };
  }

  const report = await storage.getReport(reportId);
  if (!report) throw new Error("Report not found");

  const components = await extractComponents(null, report.complaintType, report.estimatedImpact);
  const pricing = await calculatePricing(components, report.area, report.complaintType, "medium");
  buildAuditInsight(pricing.total, null);

  await saveCostEstimation({
    reportId,
    materialCost: String(pricing.material_cost),
    labourCost: String(pricing.labor_cost),
    equipmentCost: String(pricing.equipment_cost),
    transportCost: String(pricing.transport_cost),
    miscellaneousCost: String(pricing.overhead_cost),
    estimatedCost: String(pricing.total),
    confidence: Math.round((components.confidence ?? 0.7) * 100),
    modelVersion: "civic-cost-v1:auto-verify",
  });

  return pricing;
}
