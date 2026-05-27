import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { getProjects, getContractorStats, getAdminStats } from "../controllers/transparency.controller";

const router = Router();

router.get("/projects", isAuthenticated, getProjects);
router.get("/contractors", isAuthenticated, getContractorStats);
router.get("/admins", isAuthenticated, getAdminStats);

export default router;
