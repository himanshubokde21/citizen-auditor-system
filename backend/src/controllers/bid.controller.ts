import type { Request, Response } from "express";
import { storage } from "../services/storage.service";
import { api } from "@shared/routes";
import { z } from "zod";

export async function submitBid(req: any, res: Response) {
  try {
    const input = api.bids.submit.input.parse(req.body);
    const contractorId = req.user.claims.sub;
    const reportId = Number(req.params.id);

    const report = await storage.getReport(reportId);
    if (!report) return res.status(404).json({ message: "Report not found" });
    if (report.status !== "Budget Allocated") return res.status(400).json({ message: "Contract not open for bids" });

    const existing = await storage.getExistingBid(reportId, contractorId);
    if (existing) return res.status(400).json({ message: "You have already submitted a bid on this contract" });

    const bid = await storage.submitBid({ ...input, reportId, contractorId });
    res.status(201).json(bid);
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
    res.status(500).json({ message: "Failed to submit bid" });
  }
}

export async function listBidsForReport(req: any, res: Response) {
  try {
    const bids = await storage.getBidsForReport(Number(req.params.id));
    res.json(bids);
  } catch {
    res.status(500).json({ message: "Failed to fetch bids" });
  }
}

export async function acceptBid(req: any, res: Response) {
  try {
    const userId = req.user.claims.sub;
    const profile = await storage.getUserProfile(userId);
    if (!profile || profile.role !== "admin") return res.status(403).json({ message: "Admin access required" });

    const report = await storage.acceptBid(Number(req.params.bidId));
    res.json(report);
  } catch (err: any) {
    res.status(400).json({ message: err.message || "Failed to accept bid" });
  }
}

export async function getMyBids(req: any, res: Response) {
  try {
    const contractorId = req.user.claims.sub;
    const myBids = await storage.getMyBids(contractorId);
    res.json(myBids);
  } catch {
    res.status(500).json({ message: "Failed to fetch your bids" });
  }
}

export async function getMyBidForReport(req: any, res: Response) {
  try {
    const contractorId = req.user.claims.sub;
    const bid = await storage.getExistingBid(Number(req.params.id), contractorId);
    res.json(bid || null);
  } catch {
    res.status(500).json({ message: "Failed to check bid" });
  }
}
