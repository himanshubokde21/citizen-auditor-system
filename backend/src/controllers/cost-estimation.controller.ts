import type { Response } from "express";
import { storage } from "../services/storage.service";
import { analyzeImages } from "../services/vision.service";
import { extractComponentsFromVision, extractComponentsFromText } from "../services/component-extraction.service";
import { calculatePricing, buildAuditInsight } from "../services/pricing.service";
import { db } from "../db";
import { costEstimations } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import type {
  RunPipelineRequest,
  VisionAnalysisResult,
  ComponentExtractionResult,
} from "../types/cost-estimation.types";
import { log } from "../utils/logger.util";

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function requireAdmin(req: any, res: Response): Promise<boolean> {
  const profile = await storage.getUserProfile(req.user.claims.sub);
  if (profile?.role !== "admin") {
    res.status(403).json({ message: "Admin only" });
    return false;
  }
  return true;
}

// ─── Step 1: Vision Analysis ──────────────────────────────────────────────────

export async function stepVision(req: any, res: Response) {
  try {
    if (!await requireAdmin(req, res)) return;

    const { images } = req.body as RunPipelineRequest;

    if (!images || images.length === 0) {
      log("[cost-estimation] Step 1: no images — skipping vision");
      return res.json({ skipped: true, result: null });
    }

    log(`[cost-estimation] Step 1: analyzing ${images.length} image(s)`);
    const result = await analyzeImages(images);
    res.json({ skipped: false, result });
  } catch (err: any) {
    console.error("[cost-estimation] Step 1 error:", err);
    res.status(500).json({ message: err?.message || "Vision analysis failed" });
  }
}

// ─── Step 2: Component / Material Extraction ──────────────────────────────────

export async function stepComponents(req: any, res: Response) {
  try {
    if (!await requireAdmin(req, res)) return;

    const { reportId, vision } = req.body as { reportId: number; vision: VisionAnalysisResult | null };

    const report = await storage.getReport(Number(reportId));
    if (!report) return res.status(404).json({ message: "Report not found" });

    log(`[cost-estimation] Step 2: extracting components for report #${reportId}`);
    const result = vision
      ? await extractComponentsFromVision(vision, report.area, report.complaintType)
      : await extractComponentsFromText(report.area, report.complaintType, report.description, report.estimatedImpact);

    res.json(result);
  } catch (err: any) {
    console.error("[cost-estimation] Step 2 error:", err);
    res.status(500).json({ message: err?.message || "Component extraction failed" });
  }
}

// ─── Step 3: Pricing, Fraud Analysis & Save ───────────────────────────────────

export async function stepPricingAndSave(req: any, res: Response) {
  try {
    if (!await requireAdmin(req, res)) return;

    const reportId = Number(req.params.reportId);
    const { vision, components, claimedCost } = req.body as {
      vision: VisionAnalysisResult | null;
      components: ComponentExtractionResult;
      claimedCost?: number;
    };

    const report = await storage.getReport(reportId);
    if (!report) return res.status(404).json({ message: "Report not found" });

    log(`[cost-estimation] Step 3: calculating pricing for report #${reportId}`);
    const pricing = await calculatePricing(components, report.area);

    const effectiveClaimed = claimedCost ?? report.budget ?? null;
    const audit = buildAuditInsight(pricing.total, effectiveClaimed);

    const [saved] = await db.insert(costEstimations).values({
      reportId,
      source: vision ? "vision" : "text",
      visionAnalysis: vision ? JSON.stringify(vision) : null,
      imageCount: vision ? 1 : 0,
      visionConfidence: vision?.confidence ?? null,
      components: JSON.stringify(components.components),
      componentConfidence: components.confidence,
      materialCost: pricing.material_cost,
      laborCost: pricing.labor_cost,
      equipmentCost: pricing.equipment_cost,
      transportCost: pricing.transport_cost,
      totalEstimatedCost: pricing.total,
      claimedCost: effectiveClaimed ?? null,
      fraudProbability: audit.fraud_probability,
      riskLevel: audit.risk_level,
      auditRecommendations: JSON.stringify(audit.recommendations),
    }).returning();

    log(`[cost-estimation] Step 3 complete — total=₹${pricing.total} fraud=${audit.fraud_probability} risk=${audit.risk_level}`);
    res.json({ pricing, audit, savedId: saved.id });
  } catch (err: any) {
    console.error("[cost-estimation] Step 3 error:", err);
    res.status(500).json({ message: err?.message || "Pricing calculation failed" });
  }
}

// ─── Get Latest Estimation for Report ────────────────────────────────────────

export async function getEstimation(req: any, res: Response) {
  try {
    if (!await requireAdmin(req, res)) return;

    const reportId = Number(req.params.reportId);
    const [estimation] = await db
      .select()
      .from(costEstimations)
      .where(eq(costEstimations.reportId, reportId))
      .orderBy(desc(costEstimations.createdAt))
      .limit(1);

    if (!estimation) return res.status(404).json({ message: "No estimation found" });

    res.json({
      ...estimation,
      visionAnalysis: estimation.visionAnalysis ? JSON.parse(estimation.visionAnalysis) : null,
      components: estimation.components ? JSON.parse(estimation.components) : [],
      auditRecommendations: estimation.auditRecommendations ? JSON.parse(estimation.auditRecommendations) : [],
    });
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to fetch estimation" });
  }
}
