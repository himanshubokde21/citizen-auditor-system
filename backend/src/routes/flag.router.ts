import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { getFlagCounts } from "../controllers/flag.controller";
import { validateRequest, emptyQuerySchema } from "../zod";

const router = Router();

router.get("/counts", isAuthenticated, validateRequest({ query: emptyQuerySchema }), getFlagCounts);

export default router;
