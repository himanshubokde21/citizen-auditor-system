import { GoogleGenAI } from "@google/genai";
import type { VisionAnalysisResult, ImageInput } from "../types/cost-estimation.types";
import { log } from "../utils/logger.util";

function getClient(): GoogleGenAI {
  return new GoogleGenAI({ apiKey: process.env.IMAGE_ANALYSIS_API });
}

const VISION_PROMPT = `You are an expert infrastructure damage analyst for Indian municipal authorities.

Analyze this infrastructure issue image and return ONLY valid JSON with this exact structure:
{
  "issue_type": "<pothole|crack|water_leakage|broken_road|garbage|sewage|street_light|bridge_damage|other>",
  "severity": "<low|medium|high|critical>",
  "dimensions": {
    "length_cm": <number or null>,
    "width_cm": <number or null>,
    "depth_cm": <number or null>,
    "area_sqm": <number or null>
  },
  "water_leakage": <true|false>,
  "road_material": "<asphalt|concrete|gravel|unknown>",
  "visible_damage": ["<damage description 1>", "<damage description 2>"],
  "confidence": <0.0 to 1.0>,
  "raw_description": "<one sentence description of what you see>"
}

Rules:
- Use realistic dimensions based on visual scale cues
- Set confidence based on image clarity and your certainty
- Return ONLY valid JSON, no markdown, no explanation`;

export async function analyzeImage(image: ImageInput): Promise<VisionAnalysisResult> {
  const client = getClient();
  log(`[vision] Analyzing image (${image.mimeType})`);

  const response = await client.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType: image.mimeType, data: image.data } },
          { text: VISION_PROMPT },
        ],
      },
    ] as any,
  });

  const raw = (response.text || "{}").replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(raw) as VisionAnalysisResult;
  log(`[vision] Result: ${parsed.issue_type} severity=${parsed.severity} confidence=${parsed.confidence}`);
  return parsed;
}

export async function analyzeImages(images: ImageInput[]): Promise<VisionAnalysisResult> {
  if (images.length === 0) throw new Error("No images provided");
  if (images.length === 1) return analyzeImage(images[0]);

  // For multiple images — analyze each and merge, taking highest-confidence result
  const results = await Promise.all(images.map(img => analyzeImage(img).catch(err => {
    log(`[vision] Image analysis failed: ${err.message}`);
    return null;
  })));

  const valid = results.filter((r): r is VisionAnalysisResult => r !== null);
  if (valid.length === 0) throw new Error("All image analyses failed");

  // Merge: pick the highest confidence result, combine visible_damage from all
  const best = valid.reduce((a, b) => a.confidence >= b.confidence ? a : b);
  const allDamage = [...new Set(valid.flatMap(r => r.visible_damage))];
  return { ...best, visible_damage: allDamage };
}
