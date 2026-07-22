import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { getProjects, getContractorStats, getAdminStats } from "../controllers/transparency.controller";
import { validateRequest, emptyQuerySchema } from "../zod";

const router = Router();

router.get("/projects", isAuthenticated, validateRequest({ query: emptyQuerySchema }), getProjects);
router.get("/contractors", isAuthenticated, validateRequest({ query: emptyQuerySchema }), getContractorStats);
router.get("/admins", isAuthenticated, validateRequest({ query: emptyQuerySchema }), getAdminStats);

export default router;
