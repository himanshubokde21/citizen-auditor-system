import type { Request, Response } from "express";
import { storage } from "../services/storage.service";
import { authStorage } from "../replit_integrations/auth";
import { api } from "@shared/routes";
import { z } from "zod";

export async function getMe(req: any, res: Response) {
  try {
    const userId = req.user.claims.sub;
    const user = await authStorage.getUser(userId);
    const profile = await storage.getUserProfile(userId);
    res.status(200).json({ user, profile: profile || null });
  } catch {
    res.status(500).json({ message: "Internal error" });
  }
}

export async function updateRole(req: any, res: Response) {
  try {
    const input = api.users.updateRole.input.parse(req.body);
    const userId = req.user.claims.sub;
    await storage.setUserProfileRole(userId, input.role);
    res.status(200).json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: error.errors[0].message });
    res.status(500).json({ message: "Internal error" });
  }
}

export async function resetRole(req: any, res: Response) {
  try {
    const userId = req.user.claims.sub;
    await storage.clearUserProfileRole(userId);
    res.status(200).json({ success: true });
  } catch {
    res.status(500).json({ message: "Internal error" });
  }
}
