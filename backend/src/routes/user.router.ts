import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { getMe, updateRole, resetRole } from "../controllers/user.controller";

const router = Router();

router.get("/me", isAuthenticated, getMe);
router.post("/role", isAuthenticated, updateRole);
router.post("/reset-role", isAuthenticated, resetRole);

export default router;
