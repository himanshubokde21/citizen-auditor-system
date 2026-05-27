import type { Request, Response } from "express";
import { storage } from "../services/storage.service";

export async function flagReport(req: any, res: Response) {
  try {
    const reportId = Number(req.params.id);
    const userId = req.user.claims.sub;
    const { category, reason } = req.body;

    const profile = await storage.getUserProfile(userId);
    if (profile?.role !== "citizen") return res.status(403).json({ message: "Only citizens can raise flags" });

    if (!category || !reason) return res.status(400).json({ message: "Category and reason are required" });
    if (reason.trim().length < 10) return res.status(400).json({ message: "Reason must be at least 10 characters" });

    const alreadyFlagged = await storage.hasUserFlaggedReport(reportId, userId);
    if (alreadyFlagged) return res.status(409).json({ message: "You have already flagged this report" });

    const result = await storage.flagReport(reportId, userId, category, reason.trim());
    if (result.blocked) return res.status(422).json({ message: result.blockReason, inflationPct: result.inflationPct });

    res.status(201).json(result.flag);
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to submit flag" });
  }
}

export async function checkMyFlag(req: any, res: Response) {
  const reportId = Number(req.params.id);
  const userId = req.user.claims.sub;
  const flagged = await storage.hasUserFlaggedReport(reportId, userId);
  res.json({ flagged });
}

export async function getFlagCounts(_req: Request, res: Response) {
  res.json(await storage.getFlagCountsAll());
}
