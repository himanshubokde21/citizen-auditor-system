import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { getMe, updateRole, resetRole } from "../controllers/user.controller";
import { validateRequest, emptyQuerySchema, updateRoleBodySchema } from "../zod";

const router = Router();

router.get("/me", isAuthenticated, validateRequest({ query: emptyQuerySchema }), getMe);
router.post("/role", isAuthenticated, validateRequest({ body: updateRoleBodySchema, query: emptyQuerySchema }), updateRole);
router.post("/reset-role", isAuthenticated, validateRequest({ query: emptyQuerySchema }), resetRole);

export default router;
