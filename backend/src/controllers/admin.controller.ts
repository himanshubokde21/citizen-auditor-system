import type { Request, Response } from "express";
import { storage } from "../services/storage.service";
import { generateContent } from "../services/ai.service";
import { INFLATION_THRESHOLD_PCT, INFLATION_STATUS_FLAGGED, INFLATION_STATUS_NORMAL } from "../constants/inflation";

export async function getReportEstimate(req: any, res: Response) {
  try {
    const userId = req.user.claims.sub;
    const profile = await storage.getUserProfile(userId);
    if (profile?.role !== "admin") return res.status(403).json({ message: "Admin only" });

    const report = await storage.getReport(Number(req.params.reportId));
    if (!report) return res.status(404).json({ message: "Report not found" });

    const aiPrompt = `You are a government civil engineering cost estimator for India.

Analyze the following infrastructure complaint and provide a cost breakdown in Indian Rupees (₹).

Report Details:
- Area: ${report.area}
- Type: ${report.complaintType}
- Description: ${report.description}
- Estimated Impact: ${report.estimatedImpact}

Extract the work components required and estimate realistic costs in INR. Return ONLY valid JSON with this exact structure:
{
  "estimatedCost": <total cost as integer>,
  "materialCost": <material cost as integer>,
  "laborCost": <labor cost as integer>,
  "components": [
    { "name": "<component name>", "quantity": "<e.g. 50 sqm>", "unitCost": <integer>, "totalCost": <integer> }
  ],
  "assumptions": "<brief one-line note about assumptions made>"
}

Use realistic Indian market rates. Return ONLY valid JSON, no markdown.`;

    const response = await generateContent({ model: "gemini-2.5-flash", contents: aiPrompt });
    const text = (response.text || "{}").replace(/```json|```/g, "").trim();
    const data = JSON.parse(text);

    res.json({
      estimatedCost: data.estimatedCost || 0,
      materialCost: data.materialCost || 0,
      laborCost: data.laborCost || 0,
      components: data.components || [],
      assumptions: data.assumptions || "",
    });
  } catch (err) {
    console.error("Budget estimation error", err);
    res.status(500).json({ message: "Failed to generate estimate" });
  }
}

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
