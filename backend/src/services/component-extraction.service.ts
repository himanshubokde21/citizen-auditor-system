import { db } from "../db/database";
import { repairMaterials } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import type { VisionAnalysisResult, ComponentExtractionResult, RepairComponent } from "../types/cost-estimation.types";
import { log } from "../utils/logger.util";

const TYPE_MAP: Record<string, string> = {
  "pothole":                "pothole",
  "potholes":               "pothole",
  "broken road":            "broken_road",
  "broken road / potholes": "pothole",
  "road damage":            "broken_road",
  "crack":                  "crack",
  "road crack":             "crack",
  "water leakage":          "water_leakage",
  "water leak":             "water_leakage",
  "pipeline burst":         "water_leakage",
  "sewage":                 "sewage",
  "sewage overflow":        "sewage",
  "drainage":               "sewage",
  "garbage":                "garbage",
  "waste":                  "garbage",
  "street light":           "street_light",
  "streetlight":            "street_light",
  "bridge damage":          "bridge_damage",
  "broken bench":           "other",
  "graffiti":               "other",
};

function normalizeType(raw: string): string {
  const lower = raw.toLowerCase().trim();
  return TYPE_MAP[lower] ?? "other";
}

function guessSeverity(impact: string): string {
  const l = (impact || "").toLowerCase();
  if (l.includes("critical") || l.includes("extreme")) return "critical";
  if (l.includes("high"))   return "high";
  if (l.includes("medium")) return "medium";
  return "low";
}

export async function getMaterialsFromDB(
  complaintType: string,
  severity: string,
): Promise<ComponentExtractionResult> {
  const canonical = normalizeType(complaintType);
  log(`[materials] DB lookup: type=${canonical} severity=${severity}`);

  let rows = await db.select().from(repairMaterials).where(
    and(eq(repairMaterials.complaintType, canonical), eq(repairMaterials.severity, severity), eq(repairMaterials.isActive, true))
  );

  if (rows.length === 0 && severity !== "medium") {
    rows = await db.select().from(repairMaterials).where(
      and(eq(repairMaterials.complaintType, canonical), eq(repairMaterials.severity, "medium"), eq(repairMaterials.isActive, true))
    );
  }

  if (rows.length === 0) {
    rows = await db.select().from(repairMaterials).where(
      and(eq(repairMaterials.complaintType, "other"), eq(repairMaterials.severity, "medium"), eq(repairMaterials.isActive, true))
    );
  }

  const components: RepairComponent[] = rows.map(r => ({
    name:     r.name,
    quantity: r.quantity,
    unit:     r.unit,
    category: r.category as RepairComponent["category"],
  }));

  return {
    components,
    confidence: 0.9,
    issue_summary: `${canonical.replace(/_/g, " ")} repair (${severity} severity) — ${components.length} components from catalogue`,
  };
}

export async function extractComponents(
  vision: VisionAnalysisResult | null,
  complaintType: string,
  estimatedImpact: string,
): Promise<ComponentExtractionResult> {
  const severity = vision?.severity ?? guessSeverity(estimatedImpact);
  return getMaterialsFromDB(complaintType, severity);
}
