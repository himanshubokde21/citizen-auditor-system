import { Router } from "express";
import { getPublicLedger } from "../controllers/report.controller";
import { validateRequest, emptyQuerySchema } from "../zod";

const router = Router();

router.get("/", validateRequest({ query: emptyQuerySchema }), getPublicLedger);

export default router;
