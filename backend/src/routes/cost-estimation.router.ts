import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { validateRequest, reportIdParamSchema, emptyQuerySchema, runPipelineBodySchema, stepVisionBodySchema, stepComponentsBodySchema, stepPricingAndSaveBodySchema } from "../zod";
import {
  stepVision,
  stepComponents,
  stepPricingAndSave,
  getEstimation,
  runPipeline,
} from "../controllers/cost-estimation.controller";

const router = Router();

// ── Single-pass server-side pipeline (protobuf-validated inter-stage messages)
// POST body: { images?: ImageInput[], claimedCost?: number }
router.post("/run/:reportId", isAuthenticated, validateRequest({ params: reportIdParamSchema, body: runPipelineBodySchema, query: emptyQuerySchema }), runPipeline);

// ── Sequential step endpoints (legacy — still fully supported) ────────────────
router.post("/step/vision",                       isAuthenticated, validateRequest({ body: stepVisionBodySchema, query: emptyQuerySchema }), stepVision);
router.post("/step/components",                   isAuthenticated, validateRequest({ body: stepComponentsBodySchema, query: emptyQuerySchema }), stepComponents);
router.post("/step/pricing-and-save/:reportId",   isAuthenticated, validateRequest({ params: reportIdParamSchema, body: stepPricingAndSaveBodySchema, query: emptyQuerySchema }), stepPricingAndSave);

// Fetch saved estimation
router.get("/:reportId",                          isAuthenticated, validateRequest({ params: reportIdParamSchema, query: emptyQuerySchema }), getEstimation);

export default router;
