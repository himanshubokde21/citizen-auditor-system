import type { Request, Response } from "express";
import { storage } from "../services/storage.service";
import { analyzeImages } from "../services/vision.service";
import { extractComponentsFromVision, extractComponentsFromText } from "../services/component-extraction.service";
import { calculatePricing, buildAuditInsight } from "../services/pricing.service";
import { db } from "../db";
import { costEstimations } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import type { RunPipelineRequest, CostEstimationPipelineResult } from "../types/cost-estimation.types";
import { log } from "../utils/logger.util";

// ─── Run Full Pipeline ─────────────────────────────────────────────────────────

export async function runPipeline(req: any, res: Response) {
  try {
    const userId = req.user.claims.sub;
    const profile = await storage.getUserProfile(userId);
    if (profile?.role !== "admin") return res.status(403).json({ message: "Admin only" });

    const reportId = Number(req.params.reportId);
    const report = await storage.getReport(reportId);
    if (!report) return res.status(404).json({ message: "Report not found" });

    const body: RunPipelineRequest = req.body;
    const hasImages = body.images && body.images.length > 0;
    const claimedCost = body.claimedCost ?? report.budget ?? null;

    log(`[cost-estimation] Running ${hasImages ? "vision" : "text"} pipeline for report #${reportId}`);

    // ── Step 1: Vision Analysis (optional) ──────────────────────────────────
    let vision = null;
    if (hasImages) {
      try {
        vision = await analyzeImages(body.images!);
      } catch (err: any) {
        log(`[cost-estimation] Vision failed, falling back to text: ${err.message}`);
      }
    }

    // ── Step 2: Component Extraction ────────────────────────────────────────
    const extraction = vision
      ? await extractComponentsFromVision(vision, report.area, report.complaintType)
      : await extractComponentsFromText(report.area, report.complaintType, report.description, report.estimatedImpact);

    // ── Step 3: Pricing Engine ───────────────────────────────────────────────
    const pricing = await calculatePricing(extraction, report.area);

    // ── Step 4: Fraud / Audit Analysis ──────────────────────────────────────
    const audit = buildAuditInsight(pricing.total, claimedCost);

    // ── Step 5: Save to DB ───────────────────────────────────────────────────
    const [saved] = await db.insert(costEstimations).values({
      reportId,
      source: hasImages && vision ? "vision" : "text",
      visionAnalysis: vision ? JSON.stringify(vision) : null,
      imageCount: body.images?.length ?? 0,
      visionConfidence: vision?.confidence ?? null,
      components: JSON.stringify(extraction.components),
      componentConfidence: extraction.confidence,
      materialCost: pricing.material_cost,
      laborCost: pricing.labor_cost,
      equipmentCost: pricing.equipment_cost,
      transportCost: pricing.transport_cost,
      totalEstimatedCost: pricing.total,
      claimedCost: claimedCost ?? null,
      fraudProbability: audit.fraud_probability,
      riskLevel: audit.risk_level,
      auditRecommendations: JSON.stringify(audit.recommendations),
    }).returning();

    const result: CostEstimationPipelineResult = {
      reportId,
      source: saved.source as "text" | "vision",
      vision,
      components: extraction,
      pricing,
      audit,
      savedId: saved.id,
    };

    log(`[cost-estimation] Pipeline complete — total=₹${pricing.total} fraud=${audit.fraud_probability} risk=${audit.risk_level}`);
    res.json(result);
  } catch (err: any) {
    console.error("[cost-estimation] Pipeline error:", err);
    res.status(500).json({ message: err?.message || "Cost estimation pipeline failed" });
  }
}

// ─── Get Latest Estimation for Report ─────────────────────────────────────────

export async function getEstimation(req: any, res: Response) {
  try {
    const userId = req.user.claims.sub;
    const profile = await storage.getUserProfile(userId);
    if (profile?.role !== "admin") return res.status(403).json({ message: "Admin only" });

    const reportId = Number(req.params.reportId);
    const [estimation] = await db
      .select()
      .from(costEstimations)
      .where(eq(costEstimations.reportId, reportId))
      .orderBy(desc(costEstimations.createdAt))
      .limit(1);

    if (!estimation) return res.status(404).json({ message: "No estimation found" });

    // Deserialise JSON fields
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

// ─── Vision-only (image analysis without full pipeline) ──────────────────────

export async function analyzeVisionOnly(req: any, res: Response) {
  try {
    const userId = req.user.claims.sub;
    const profile = await storage.getUserProfile(userId);
    if (profile?.role !== "admin") return res.status(403).json({ message: "Admin only" });

    const { images } = req.body as RunPipelineRequest;
    if (!images || images.length === 0) return res.status(400).json({ message: "images are required" });

    const vision = await analyzeImages(images);
    res.json(vision);
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Vision analysis failed" });
  }
}
