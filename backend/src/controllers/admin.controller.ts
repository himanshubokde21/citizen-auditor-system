import type { Request, Response } from "express";
import { storage } from "../services/storage.service";
import { INFLATION_THRESHOLD_PCT, INFLATION_STATUS_FLAGGED, INFLATION_STATUS_NORMAL } from "../constants/inflation";

export async function allocateBudget(req: any, res: Response) {
  try {
    const userId = req.user.claims.sub;
    const profile = await storage.getUserProfile(userId);
    if (profile?.role !== "admin") return res.status(403).json({ message: "Admin only" });

    const { finalBudget, estimatedCost, materialCost, laborCost, duration, requiredSkills } = req.body;

    if (!finalBudget || finalBudget <= 0) return res.status(400).json({ message: "finalBudget is required and must be positive" });
    if (!estimatedCost || estimatedCost <= 0) return res.status(400).json({ message: "estimatedCost is required" });
    if (!duration || !requiredSkills) return res.status(400).json({ message: "duration and requiredSkills are required" });

    const inflationPercentage = ((finalBudget - estimatedCost) / estimatedCost) * 100;
    const inflationStatus = inflationPercentage > INFLATION_THRESHOLD_PCT ? INFLATION_STATUS_FLAGGED : INFLATION_STATUS_NORMAL;

    const report = await storage.allocateBudget(Number(req.params.reportId), {
      finalBudget: Number(finalBudget),
      estimatedCost: Number(estimatedCost),
      materialCost: Number(materialCost) || 0,
      laborCost: Number(laborCost) || 0,
      inflationPercentage,
      inflationStatus,
      duration,
      requiredSkills,
    });

    res.json({ report, inflationPercentage, inflationStatus });
  } catch (err) {
    console.error("Budget allocation error", err);
    res.status(500).json({ message: "Failed to allocate budget" });
  }
}

export async function getFlags(req: any, res: Response) {
  try {
    const userId = req.user.claims.sub;
    const profile = await storage.getUserProfile(userId);
    if (profile?.role !== "admin") return res.status(403).json({ message: "Admin only" });
    res.json(await storage.getAllFlagsWithReports());
  } catch {
    res.status(500).json({ message: "Failed to fetch flags" });
  }
}

export async function approveFlag(req: any, res: Response) {
  try {
    const userId = req.user.claims.sub;
    const profile = await storage.getUserProfile(userId);
    if (profile?.role !== "admin") return res.status(403).json({ message: "Admin only" });
    await storage.approveFlag(Number(req.params.id));
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to approve flag" });
  }
}

export async function dismissFlag(req: any, res: Response) {
  try {
    const userId = req.user.claims.sub;
    const profile = await storage.getUserProfile(userId);
    if (profile?.role !== "admin") return res.status(403).json({ message: "Admin only" });
    await storage.dismissFlag(Number(req.params.id));
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to dismiss flag" });
  }
}

export async function getCorruptionStats(req: any, res: Response) {
  try {
    const userId = req.user.claims.sub;
    const profile = await storage.getUserProfile(userId);
    if (profile?.role !== "admin") return res.status(403).json({ message: "Admin only" });
    res.json(await storage.getCorruptionStats());
  } catch {
    res.status(500).json({ message: "Failed to compute corruption stats" });
  }
}
