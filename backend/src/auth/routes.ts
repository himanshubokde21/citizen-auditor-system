import type { Express, Request, Response } from "express";
import { getAuthUser, loginWithEmailPassword, signUpWithEmailPassword } from "./auth.service";
import { zUserRole } from "@shared/models/user-profiles";
import { z } from "zod";

const authBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  role: zUserRole,
});

const authCookie = "auth_user_id";

export function getAuthUserId(req: Request): string | undefined {
  const cookieHeader = req.headers.cookie ?? "";
  const cookies = Object.fromEntries(cookieHeader.split(";").map((cookie) => {
    const [key, ...value] = cookie.trim().split("=");
    return [key, decodeURIComponent(value.join("="))];
  }).filter(([key]) => key));
  return cookies[authCookie];
}

export function setAuthCookie(res: Response, userId: string) {
  res.cookie(authCookie, userId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(authCookie, { path: "/" });
}

export function registerAuthRoutes(app: Express) {
  app.get("/api/auth/user", async (req, res) => {
    const userId = getAuthUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    const user = await getAuthUser(userId);
    if (!user) return res.status(401).json({ message: "Unauthorized" });
    return res.json(user);
  });

  app.post("/api/auth/login", async (req, res) => {
    const parsed = authBodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid login request" });
    const user = await loginWithEmailPassword(parsed.data);
    if (!user) return res.status(401).json({ message: "Invalid credentials for selected role" });
    setAuthCookie(res, user.id);
    return res.json(user);
  });

  app.post("/api/auth/signup", async (req, res) => {
    const parsed = authBodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid sign up request" });
    const user = await signUpWithEmailPassword(parsed.data);
    setAuthCookie(res, user.id);
    return res.status(201).json(user);
  });

  app.post("/api/logout", (_req, res) => {
    clearAuthCookie(res);
    return res.status(204).send();
  });
}
