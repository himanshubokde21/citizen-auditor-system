import { Router } from "express";
import { verifyBlockchain } from "../controllers/report.controller";

const router = Router();

router.get("/verify", verifyBlockchain);

export default router;
