import type { Request, Response } from "express";
import { storage } from "../services/storage.service";

export async function getProjects(_req: Request, res: Response) {
  try {
    res.json(await storage.getTransparencyProjects());
  } catch {
    res.status(500).json({ message: "Failed to fetch transparency projects" });
  }
}

export async function getContractorStats(_req: Request, res: Response) {
  try {
    res.json(await storage.getTransparencyContractorStats());
  } catch {
    res.status(500).json({ message: "Failed to fetch contractor stats" });
  }
}

export async function getAdminStats(_req: Request, res: Response) {
  try {
    res.json(await storage.getTransparencyAdminStats());
  } catch {
    res.status(500).json({ message: "Failed to fetch admin stats" });
  }
}
