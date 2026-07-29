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
  log(`[materials] Schema no longer includes a complaint-type material catalogue; using reusable default component set for ${canonical}/${severity}`);

  const components: RepairComponent[] = [
    { name: `${canonical.replace(/_/g, " ")} materials`, quantity: severity === "critical" ? 4 : severity === "high" ? 3 : 2, unit: "units", category: "material" },
    { name: "Skilled labour", quantity: severity === "critical" ? 12 : severity === "high" ? 8 : 4, unit: "hours", category: "labor" },
    { name: "Equipment usage", quantity: severity === "critical" ? 6 : severity === "high" ? 4 : 2, unit: "hours", category: "equipment" },
    { name: "Transport", quantity: 1, unit: "trips", category: "transport" },
  ];

  return {
    components,
    confidence: 0.55,
    issue_summary: `${canonical.replace(/_/g, " ")} repair (${severity} severity) — default components; material catalogue is not represented in the current schema`,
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
