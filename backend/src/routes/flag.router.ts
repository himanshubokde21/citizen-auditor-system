import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { getFlagCounts } from "../controllers/flag.controller";

const router = Router();

router.get("/counts", isAuthenticated, getFlagCounts);

export default router;
