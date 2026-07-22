import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { validateRequest, allocateBudgetBodySchema, reportIdParamSchema, numericIdParamSchema, emptyQuerySchema } from "../zod";
import {
  allocateBudget,
  getFlags,
  approveFlag,
  dismissFlag,
  getCorruptionStats,
} from "../controllers/admin.controller";

const router = Router();

router.post("/allocate-budget/:reportId", isAuthenticated, validateRequest({ params: reportIdParamSchema, body: allocateBudgetBodySchema, query: emptyQuerySchema }), allocateBudget);
router.get("/flags", isAuthenticated, validateRequest({ query: emptyQuerySchema }), getFlags);
router.post("/flags/:id/approve", isAuthenticated, validateRequest({ params: numericIdParamSchema, query: emptyQuerySchema }), approveFlag);
router.post("/flags/:id/dismiss", isAuthenticated, validateRequest({ params: numericIdParamSchema, query: emptyQuerySchema }), dismissFlag);
router.get("/corruption-stats", isAuthenticated, validateRequest({ query: emptyQuerySchema }), getCorruptionStats);

export default router;
