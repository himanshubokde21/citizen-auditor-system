import type { Request, Response } from "express";
import { storage } from "../services/storage.service";
import { analyzeImages } from "../services/vision.service";
import { extractComponents } from "../services/component-extraction.service";
import { buildAuditInsight, calculatePricing } from "../services/pricing.service";
import { getLatestCostEstimation, saveCostEstimation } from "../services/storage/cost-estimations.storage";
import { ApiError } from "../utils/ApiError.util";
import { ApiResponse } from "../utils/ApiResponse.util";
import { AsyncHandler } from "../utils/Asynchandler.util";
import type { ComponentExtractionResult, ImageInput, VisionAnalysisResult } from "../types/cost-estimation.types";

function requireAdmin(req: Request) {
  if (req.users?.role !== "admin") throw new ApiError(403, "Admin access required");
}

function getStoredReportImages(report: { images?: string | null }): ImageInput[] {
  if (!report.images) return [];
  try {
    const parsed = JSON.parse(report.images);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((image) => ({ data: image?.data, mimeType: image?.mimeType }))
      .filter((image): image is ImageInput =>
        typeof image.data === "string" &&
        ["image/jpeg", "image/png", "image/webp"].includes(image.mimeType)
      );
  } catch {
    return [];
  }
}

function getRequestImages(req: Request, report: { images?: string | null }): ImageInput[] {
  return [
    ...getStoredReportImages(report),
    ...((req.body?.images ?? []) as ImageInput[]),
    ...((req.body?.additionalImages ?? []) as ImageInput[]),
  ];
}

export const getCostEstimation = AsyncHandler(async (req: Request, res: Response) => {
  requireAdmin(req);

  const estimation = await getLatestCostEstimation(String(req.params.reportId));
  if (!estimation) {
    return res.status(404).json({ message: "Cost estimation not found" });
  }

  return res.status(200).json({
    material_cost: Number(estimation.materialCost),
    labour_cost: Number(estimation.labourCost),
    equipment_cost: Number(estimation.equipmentCost),
    transport_cost: Number(estimation.transportCost),
    miscellaneous_cost: Number(estimation.miscellaneousCost),
    estimated_cost: Number(estimation.estimatedCost),
    confidence: estimation.confidence,
    model_version: estimation.modelVersion,
  });
});

export const runVisionStep = AsyncHandler(async (req: Request, res: Response) => {
  requireAdmin(req);

  const report = await storage.getReport(req.body.reportId);
  if (!report) throw new ApiError(404, "Report not found");

  const images = getRequestImages(req, report);
  if (images.length === 0) {
    return res.status(200).json(new ApiResponse(200, { imageCount: 0, result: null }, "No images available for vision analysis"));
  }

  try {
    const result = await analyzeImages(images, report.complaintType);
    return res.status(200).json(new ApiResponse(200, { imageCount: images.length, result }, "Vision analysis completed"));
  } catch (error) {
    return res.status(200).json(new ApiResponse(200, {
      imageCount: images.length,
      result: null,
      warning: error instanceof Error ? error.message : String(error),
    }, "Vision analysis skipped"));
  }
});

export const runComponentsStep = AsyncHandler(async (req: Request, res: Response) => {
  requireAdmin(req);

  const report = await storage.getReport(req.body.reportId);
  if (!report) throw new ApiError(404, "Report not found");

  const components = await extractComponents(
    (req.body.vision ?? null) as VisionAnalysisResult | null,
    report.complaintType,
    report.estimatedImpact,
  );

  return res.status(200).json(new ApiResponse(200, components, "Components extracted"));
});

export const runPricingAndSaveStep = AsyncHandler(async (req: Request, res: Response) => {
  requireAdmin(req);

  const report = await storage.getReport(String(req.params.id));
  if (!report) throw new ApiError(404, "Report not found");

  const vision = (req.body.vision ?? null) as VisionAnalysisResult | null;
  const components = req.body.components as ComponentExtractionResult;
  if (!components?.components?.length) throw new ApiError(400, "Components are required before pricing");

  const severity = vision?.severity ?? "medium";
  const pricing = await calculatePricing(components, report.area, report.complaintType, severity);
  const audit = buildAuditInsight(pricing.total, req.body.claimedCost ?? null);
  const saved = await saveCostEstimation({
    reportId: String(report.id),
    materialCost: String(pricing.material_cost),
    labourCost: String(pricing.labor_cost),
    equipmentCost: String(pricing.equipment_cost),
    transportCost: String(pricing.transport_cost),
    miscellaneousCost: String(pricing.overhead_cost),
    estimatedCost: String(pricing.total),
    confidence: Math.round((components.confidence ?? vision?.confidence ?? 0.7) * 100),
    modelVersion: "civic-cost-v1",
  });

  return res.status(200).json(new ApiResponse(200, { pricing, audit, savedId: saved.id }, "Pricing saved"));
});
