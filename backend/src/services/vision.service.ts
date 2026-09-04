import type { VisionAnalysisResult, ImageInput } from "../types/cost-estimation.types";
import { log } from "../utils/logger.util";

// ─── Department-specific analysis prompts ─────────────────────────────────────

const BASE_RESPONSE_SCHEMA = `
Return ONLY valid JSON, no markdown, no explanation:
{
  "issue_type": "<type>",
  "severity": "low|medium|high|critical",
  "dimensions": {
    "length_cm": <number or null>,
    "width_cm": <number or null>,
    "depth_cm": <number or null>,
    "area_sqm": <number or null>
  },
  "water_leakage": true|false,
  "road_material": "asphalt|concrete|gravel|pipe|unknown",
  "visible_damage": ["damage description 1", "damage description 2"],
  "confidence": 0.0-1.0,
  "raw_description": "one concise sentence describing the issue"
}`;

function buildPrompt(complaintType: string): string {
  const t = complaintType.toLowerCase();

  if (t.includes("water") || t.includes("leakage") || t.includes("pipeline") || t.includes("pipe")) {
    return `You are an expert water infrastructure inspector for Indian municipal authorities.

Analyze the image for water supply or pipeline issues. Look for: visible leaks, burst pipes, water seepage through road, wet patches, pipe corrosion, excavation damage.

issue_type options: "water_leakage|pipe_burst|seepage|contamination|infrastructure_damage|other"

Estimate water flow rate, affected area, and whether the road surface is compromised.
${BASE_RESPONSE_SCHEMA}`;
  }

  if (t.includes("sewage") || t.includes("drainage") || t.includes("drain")) {
    return `You are an expert sewage and drainage inspector for Indian municipal authorities.

Analyze the image for sewage or drainage issues. Look for: overflow, blockage signs, manhole condition, flooding, contaminated water, broken drain covers, odor indicators (discoloration).

issue_type options: "sewage_overflow|drainage_block|manhole_damage|flooding|pipe_damage|other"

Assess health hazard level and extent of contamination.
${BASE_RESPONSE_SCHEMA}`;
  }

  if (t.includes("street light") || t.includes("streetlight") || t.includes("light") || t.includes("electrical")) {
    return `You are an expert electrical infrastructure inspector for Indian municipal authorities.

Analyze the image for street lighting or electrical issues. Look for: broken fixtures, exposed wiring, leaning poles, burnt fittings, missing covers, vandalism.

issue_type options: "broken_fixture|exposed_wiring|pole_damage|missing_cover|burnt_fitting|other"

Assess electrical safety hazard level and whether the pole is structurally stable.
${BASE_RESPONSE_SCHEMA}`;
  }

  if (t.includes("garbage") || t.includes("waste") || t.includes("sanitation")) {
    return `You are an expert sanitation inspector for Indian municipal authorities.

Analyze the image for solid waste or garbage issues. Look for: illegal dumping, overflowing bins, scattered waste, construction debris, biomedical waste, area affected.

issue_type options: "illegal_dump|bin_overflow|scattered_waste|construction_debris|biomedical_waste|other"

Estimate volume (cubic meters), health hazard level, and approximate area covered.
${BASE_RESPONSE_SCHEMA}`;
  }

  if (t.includes("bridge") || t.includes("flyover") || t.includes("overpass")) {
    return `You are an expert structural engineering inspector for Indian municipal authorities.

Analyze the image for bridge or flyover structural issues. Look for: concrete spalling, rebar exposure, cracks in pillars/deck, expansion joint damage, railing issues, water seepage.

issue_type options: "spalling|rebar_exposure|structural_crack|joint_damage|railing_damage|other"

Assess structural safety risk and urgency of repair.
${BASE_RESPONSE_SCHEMA}`;
  }

  // Default: Road / Pothole / General infrastructure
  return `You are an expert road infrastructure inspector for Indian municipal authorities.

Analyze the image for road damage or infrastructure issues. Look for: potholes, road cracks, broken surface, subsidence, erosion, damaged kerbs or footpaths.

issue_type options: "pothole|road_crack|broken_road|subsidence|surface_erosion|kerb_damage|other"

Estimate pothole/crack dimensions from visual scale cues (nearby vehicles, feet, road markings).
${BASE_RESPONSE_SCHEMA}`;
}

// ─── Gemini Vision API call ───────────────────────────────────────────────────

async function callGeminiVision(imageData: string, mimeType: string, prompt: string): Promise<string> {
  const apiKey = process.env.IMAGE_ANALYSIS_API;
  if (!apiKey) throw new Error("IMAGE_ANALYSIS_API key not configured");

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

  const body = {
    contents: [{
      parts: [
        { inline_data: { mime_type: mimeType, data: imageData } },
        { text: prompt },
      ],
    }],
    generationConfig: { temperature: 0.1, maxOutputTokens: 1024 },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });

  const json = await res.json() as any;

  if (!res.ok) {
    const apiMsg = json?.error?.message || `HTTP ${res.status}`;
    // Surface the real error so callers can distinguish quota vs network vs auth
    throw new Error(`Vision API: ${apiMsg}`);
  }

  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Vision API returned an empty response");
  return text;
}

// ─── Single image analysis ────────────────────────────────────────────────────

export async function analyzeImage(image: ImageInput, prompt: string): Promise<VisionAnalysisResult> {
  log(`[vision] Analyzing image (${image.mimeType})`);
  const raw = await callGeminiVision(image.data, image.mimeType, prompt);
  const cleaned = raw.replace(/```json\n?|```/g, "").trim();
  const parsed = JSON.parse(cleaned) as VisionAnalysisResult;
  log(`[vision] Result: ${parsed.issue_type} severity=${parsed.severity} confidence=${parsed.confidence}`);
  return parsed;
}

// ─── Multi-image analysis (takes best result by confidence) ──────────────────

export async function analyzeImages(
  images: ImageInput[],
  complaintType = "road damage",
): Promise<VisionAnalysisResult> {
  if (images.length === 0) throw new Error("No images provided");

  const prompt = buildPrompt(complaintType);
  log(`[vision] Using ${complaintType}-specific prompt for ${images.length} image(s)`);

  const toAnalyze = images.slice(0, 3);
  const errors: string[] = [];

  const results = await Promise.all(
    toAnalyze.map(img =>
      analyzeImage(img, prompt).catch(err => {
        errors.push(err.message);
        log(`[vision] Image failed: ${err.message}`);
        return null;
      })
    )
  );

  const valid = results.filter((r): r is VisionAnalysisResult => r !== null);

  if (valid.length === 0) {
    throw new Error(errors[0] || "Image analysis failed");
  }

  // Merge: take highest-confidence result, union all damage observations
  const best = valid.reduce((a, b) => a.confidence >= b.confidence ? a : b);
  const allDamage = Array.from(new Set(valid.flatMap(r => r.visible_damage)));
  return { ...best, visible_damage: allDamage };
}
