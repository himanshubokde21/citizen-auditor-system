import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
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
router.post("/run/:reportId", isAuthenticated, runPipeline);

// ── Sequential step endpoints (legacy — still fully supported) ────────────────
router.post("/step/vision",                       isAuthenticated, stepVision);
router.post("/step/components",                   isAuthenticated, stepComponents);
router.post("/step/pricing-and-save/:reportId",   isAuthenticated, stepPricingAndSave);

// Fetch saved estimation
router.get("/:reportId",                          isAuthenticated, getEstimation);

export default router;
