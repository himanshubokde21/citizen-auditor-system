import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import {
  runPipeline,
  getEstimation,
  analyzeVisionOnly,
} from "../controllers/cost-estimation.controller";

const router = Router();

router.post("/pipeline/:reportId",  isAuthenticated, runPipeline);
router.get("/:reportId",            isAuthenticated, getEstimation);
router.post("/vision",              isAuthenticated, analyzeVisionOnly);

export default router;
