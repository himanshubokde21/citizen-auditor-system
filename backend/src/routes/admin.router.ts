import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import {
  allocateBudget,
  getFlags,
  approveFlag,
  dismissFlag,
  getCorruptionStats,
} from "../controllers/admin.controller";

const router = Router();

router.post("/allocate-budget/:reportId", isAuthenticated, allocateBudget);
router.get("/flags", isAuthenticated, getFlags);
router.post("/flags/:id/approve", isAuthenticated, approveFlag);
router.post("/flags/:id/dismiss", isAuthenticated, dismissFlag);
router.get("/corruption-stats", isAuthenticated, getCorruptionStats);

export default router;
