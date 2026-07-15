import type { Response } from "express";
import { storage } from "../services/storage.service";
import { analyzeImages } from "../services/vision.service";
import { extractComponents } from "../services/component-extraction.service";
import { calculatePricing, buildAuditInsight } from "../services/pricing.service";
import { db } from "../db";
import { costEstimations } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import type { ImageInput, VisionAnalysisResult, ComponentExtractionResult, RunPipelineRequest } from "../types/cost-estimation.types";
import { log } from "../utils/logger.util";
import { proto } from "../proto";

async function requireAdmin(req: any, res: Response): Promise<boolean> {
  const profile = await storage.getUserProfile(req.user.claims.sub);
  if (profile?.role !== "admin") { res.status(403).json({ message: "Admin only" }); return false; }
  return true;
}

// ── Step 1: Vision Analysis ────────────────────────────────────────────────────
// Always returns 200. If vision fails (quota, network), returns skipped=true + warning
// so the frontend can continue to Steps 2 & 3 with text-based analysis.
export async function stepVision(req: any, res: Response) {
  try {
    if (!await requireAdmin(req, res)) return;
    const { images } = req.body as { images?: ImageInput[] };

    if (!images || images.length === 0) {
      log("[cost-estimation] Step 1: no images — skipping vision");
      return res.json({ skipped: true, result: null, warning: null });
    }

    log(`[cost-estimation] Step 1: analyzing ${images.length} image(s)`);
    try {
      const result = await analyzeImages(images);
      return res.json({ skipped: false, result, warning: null });
    } catch (visionErr: any) {
      // Vision failed (quota exceeded, network error, etc.)
      // Return a graceful skip so the pipeline can continue with text data
      log(`[cost-estimation] Step 1 vision failed (graceful skip): ${visionErr.message}`);
      return res.json({ skipped: true, result: null, warning: visionErr.message });
    }
  } catch (err: any) {
    console.error("[cost-estimation] Step 1 error:", err);
    res.status(500).json({ message: err?.message || "Vision analysis failed" });
  }
}

// ── Step 2: Material Extraction (DB lookup — no API) ───────────────────────────
export async function stepComponents(req: any, res: Response) {
  try {
    if (!await requireAdmin(req, res)) return;
    const { reportId, vision } = req.body as { reportId: number; vision: VisionAnalysisResult | null };
    const report = await storage.getReport(Number(reportId));
    if (!report) return res.status(404).json({ message: "Report not found" });
    log(`[cost-estimation] Step 2: DB material lookup for report #${reportId}`);
    const result = await extractComponents(vision, report.complaintType, report.estimatedImpact);
    res.json(result);
  } catch (err: any) {
    console.error("[cost-estimation] Step 2 error:", err);
    res.status(500).json({ message: err?.message || "Material extraction failed" });
  }
}

// ── Step 3: Pricing (cached 5 min) + Save ─────────────────────────────────────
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

    const severity = vision?.severity ?? "medium";
    log(`[cost-estimation] Step 3: pricing for report #${reportId} (${report.complaintType}::${severity})`);
    const pricing = await calculatePricing(components, report.area, report.complaintType, severity);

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

    log(`[cost-estimation] Step 3 done — total=₹${pricing.total} risk=${audit.risk_level}`);
    res.json({ pricing, audit, savedId: saved.id });
  } catch (err: any) {
    console.error("[cost-estimation] Step 3 error:", err);
    res.status(500).json({ message: err?.message || "Pricing calculation failed" });
  }
}

// ── Get Latest Estimation ──────────────────────────────────────────────────────
export async function getEstimation(req: any, res: Response) {
  try {
    if (!await requireAdmin(req, res)) return;
    const reportId = Number(req.params.reportId);
    const [estimation] = await db.select().from(costEstimations)
      .where(eq(costEstimations.reportId, reportId))
      .orderBy(desc(costEstimations.createdAt)).limit(1);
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

// ── Single-pass pipeline: runs all 3 stages server-side ───────────────────────
// Uses protobuf to encode and validate inter-stage messages so the schema is
// enforced at every boundary — no extra browser round-trips needed.
export async function runPipeline(req: any, res: Response) {
  try {
    if (!await requireAdmin(req, res)) return;

    const reportId = Number(req.params.reportId);
    const { images, claimedCost } = req.body as RunPipelineRequest;

    const report = await storage.getReport(reportId);
    if (!report) return res.status(404).json({ message: "Report not found" });

    // ── Stage 1: Vision Analysis ─────────────────────────────────────────────
    log(`[pipeline] reportId=${reportId} stage=vision images=${images?.length ?? 0}`);
    let visionResult: VisionAnalysisResult | null = null;
    let visionSkipped = true;
    let visionWarning: string | null = null;

    if (images && images.length > 0) {
      try {
        visionResult = await analyzeImages(images);
        visionSkipped = false;
        // Encode through protobuf to validate the schema contract
        const visionBuf = proto.encodeVision(visionResult);
        visionResult = proto.decodeVision(visionBuf);
        log(`[pipeline] stage=vision ok confidence=${visionResult.confidence}`);
      } catch (e: any) {
        visionWarning = e.message;
        log(`[pipeline] stage=vision skipped: ${visionWarning}`);
      }
    }

    // ── Stage 2: Component Extraction ────────────────────────────────────────
    log(`[pipeline] reportId=${reportId} stage=components`);
    const rawComponents = await extractComponents(
      visionResult,
      report.complaintType,
      report.estimatedImpact,
    );
    // Encode through protobuf to validate schema contract
    const componentsBuf = proto.encodeComponents(rawComponents);
    const components: ComponentExtractionResult = proto.decodeComponents(componentsBuf);
    log(`[pipeline] stage=components ok count=${components.components.length}`);

    // ── Stage 3: Pricing + Audit ──────────────────────────────────────────────
    log(`[pipeline] reportId=${reportId} stage=pricing`);
    const severity = visionResult?.severity ?? "medium";
    const rawPricing = await calculatePricing(
      components,
      report.area,
      report.complaintType,
      severity,
    );
    // Encode through protobuf to validate schema contract
    const pricingBuf = proto.encodePricing(rawPricing);
    const pricing = proto.decodePricing(pricingBuf);
    log(`[pipeline] stage=pricing ok total=₹${pricing.total}`);

    const effectiveClaimed = claimedCost ?? report.budget ?? null;
    const audit = buildAuditInsight(pricing.total, effectiveClaimed);

    // ── Persist ───────────────────────────────────────────────────────────────
    const [saved] = await db.insert(costEstimations).values({
      reportId,
      source: visionSkipped ? "text" : "vision",
      visionAnalysis: visionResult ? JSON.stringify(visionResult) : null,
      imageCount: images?.length ?? 0,
      visionConfidence: visionResult?.confidence ?? null,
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

    log(`[pipeline] reportId=${reportId} done — risk=${audit.risk_level} savedId=${saved.id}`);

    res.json({
      reportId,
      source: visionSkipped ? "text" : "vision",
      visionSkipped,
      visionWarning,
      vision: visionResult,
      components,
      pricing,
      audit,
      savedId: saved.id,
    });
  } catch (err: any) {
    console.error("[pipeline] error:", err);
    res.status(500).json({ message: err?.message || "Pipeline failed" });
  }
}
