import { db } from "../db/database";
import { materials } from "@shared/models/materials";
import { eq } from "drizzle-orm";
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

function categoryForComplaint(canonical: string): string {
  if (["pothole", "broken_road", "crack"].includes(canonical)) return "road_material";
  if (canonical === "water_leakage") return "water_supply";
  if (canonical === "sewage" || canonical === "garbage") return "sanitation";
  if (canonical === "street_light") return "electrical";
  if (canonical === "bridge_damage") return "road_material";
  return "road_material";
}

function severityMultiplier(severity: string): number {
  if (severity === "critical") return 4;
  if (severity === "high") return 3;
  if (severity === "medium") return 2;
  return 1;
}

export async function getMaterialsFromDB(
  complaintType: string,
  severity: string,
): Promise<ComponentExtractionResult> {
  const canonical = normalizeType(complaintType);
  const multiplier = severityMultiplier(severity);
  const materialCategory = categoryForComplaint(canonical);
  log(`[materials] DB lookup: category=${materialCategory} type=${canonical} severity=${severity}`);

  const rows = await db.select().from(materials).where(eq(materials.category, materialCategory)).limit(4);
  const materialComponents: RepairComponent[] = rows.map(row => ({
    name: row.name,
    quantity: multiplier,
    unit: row.unit,
    category: "material",
  }));

  const components: RepairComponent[] = [
    ...materialComponents,
    { name: "Skilled labour", quantity: multiplier * 4, unit: "hours", category: "labor" },
    { name: "Equipment usage", quantity: multiplier * 2, unit: "hours", category: "equipment" },
    { name: "Transport", quantity: 1, unit: "trips", category: "transport" },
  ];

  return {
    components,
    confidence: rows.length > 0 ? 0.75 : 0.55,
    issue_summary: `${canonical.replace(/_/g, " ")} repair (${severity} severity) — ${rows.length} schema-backed material entries`,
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
