import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { runComponentsStep, runPricingAndSaveStep, runVisionStep, getCostEstimation } from "../controllers/cost-estimation.controller";
import { validateRequest, numericIdParamSchema, stepComponentsBodySchema, stepPricingAndSaveBodySchema, stepVisionBodySchema, emptyQuerySchema, getCostEstimationParamSchema } from "../zod";

const router = Router();

router.get("/:reportId", isAuthenticated, validateRequest({ params: getCostEstimationParamSchema, query: emptyQuerySchema }), getCostEstimation);
router.post("/step/vision", isAuthenticated, validateRequest({ body: stepVisionBodySchema }), runVisionStep);
router.post("/step/components", isAuthenticated, validateRequest({ body: stepComponentsBodySchema }), runComponentsStep);
router.post("/step/pricing-and-save/:id", isAuthenticated, validateRequest({ params: numericIdParamSchema, body: stepPricingAndSaveBodySchema }), runPricingAndSaveStep);

export default router;
