import type { VisionAnalysisResult, ImageInput } from "../types/cost-estimation.types";
import { log } from "../utils/logger.util";

async function callGeminiVision(imageData: string, mimeType: string): Promise<string> {
  const apiKey = process.env.IMAGE_ANALYSIS_API;
  if (!apiKey) throw new Error("IMAGE_ANALYSIS_API key not configured");

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

  const body = {
    contents: [{
      parts: [
        { inline_data: { mime_type: mimeType, data: imageData } },
        { text: VISION_PROMPT },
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
    // Surface the real API error message (quota, auth, model errors)
    const apiMsg = json?.error?.message || `HTTP ${res.status}`;
    throw new Error(`Vision API: ${apiMsg}`);
  }

  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Vision API returned an empty response");
  return text;
}

const VISION_PROMPT = `You are an expert infrastructure damage analyst for Indian municipal authorities.

Analyze the image and return ONLY valid JSON. No markdown, no explanation, no code blocks.

{
  "issue_type": "pothole|crack|water_leakage|broken_road|garbage|sewage|street_light|bridge_damage|other",
  "severity": "low|medium|high|critical",
  "dimensions": {
    "length_cm": <number or null>,
    "width_cm": <number or null>,
    "depth_cm": <number or null>,
    "area_sqm": <number or null>
  },
  "water_leakage": true|false,
  "road_material": "asphalt|concrete|gravel|unknown",
  "visible_damage": ["damage 1", "damage 2"],
  "confidence": 0.0-1.0,
  "raw_description": "one sentence description"
}

Estimate dimensions from visual scale cues. Return ONLY the JSON object.`;

export async function analyzeImage(image: ImageInput): Promise<VisionAnalysisResult> {
  log(`[vision] Analyzing image (${image.mimeType})`);
  const raw = await callGeminiVision(image.data, image.mimeType);
  const cleaned = raw.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(cleaned) as VisionAnalysisResult;
  log(`[vision] Result: ${parsed.issue_type} severity=${parsed.severity} confidence=${parsed.confidence}`);
  return parsed;
}

export async function analyzeImages(images: ImageInput[]): Promise<VisionAnalysisResult> {
  if (images.length === 0) throw new Error("No images provided");

  const toAnalyze = images.slice(0, 3);
  const errors: string[] = [];

  const results = await Promise.all(
    toAnalyze.map(img =>
      analyzeImage(img).catch(err => {
        errors.push(err.message);
        log(`[vision] Image failed: ${err.message}`);
        return null;
      })
    )
  );

  const valid = results.filter((r): r is VisionAnalysisResult => r !== null);

  if (valid.length === 0) {
    // Throw the first real error so the caller can surface it properly
    throw new Error(errors[0] || "Image analysis failed");
  }

  const best = valid.reduce((a, b) => a.confidence >= b.confidence ? a : b);
  const allDamage = [...new Set(valid.flatMap(r => r.visible_damage))];
  return { ...best, visible_damage: allDamage };
}
