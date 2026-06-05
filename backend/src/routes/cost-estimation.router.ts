import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import {
  stepVision,
  stepComponents,
  stepPricingAndSave,
  getEstimation,
} from "../controllers/cost-estimation.controller";

const router = Router();

// Sequential step endpoints — called one-by-one from the frontend
router.post("/step/vision",                       isAuthenticated, stepVision);
router.post("/step/components",                   isAuthenticated, stepComponents);
router.post("/step/pricing-and-save/:reportId",   isAuthenticated, stepPricingAndSave);

// Fetch saved estimation
router.get("/:reportId",                          isAuthenticated, getEstimation);

export default router;
