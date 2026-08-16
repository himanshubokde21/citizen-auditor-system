import type { Request, Response, NextFunction } from "express";
import { getAuthUser, getAuthUserId } from "../auth/auth.service";

export async function isAuthenticated(req: Request, res: Response, next: NextFunction) {
  const userId = await getAuthUserId(req);
  if (!userId) return res.status(401).json({ message: "Unauthorized" });

  const user = await getAuthUser(userId);
  if (!user) return res.status(401).json({ message: "Unauthorized" });

  req.users = user;
  return next();
}
