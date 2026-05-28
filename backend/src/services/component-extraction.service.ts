import { GoogleGenAI } from "@google/genai";
import type { VisionAnalysisResult, ComponentExtractionResult, RepairComponent } from "../types/cost-estimation.types";
import { log } from "../utils/logger.util";

function getClient(): GoogleGenAI {
  return new GoogleGenAI({ apiKey: process.env.COMPONENT_EXTRACTION_API });
}

function buildPromptFromVision(vision: VisionAnalysisResult, area: string, complaintType: string): string {
  return `You are a civil engineering procurement specialist for India.

Based on this infrastructure issue analysis, identify ALL required repair components.

Issue Details:
- Location: ${area}
- Type: ${complaintType}
- Detected Issue: ${vision.issue_type} (severity: ${vision.severity})
- Dimensions: ${JSON.stringify(vision.dimensions)}
- Road Material: ${vision.road_material}
- Water Leakage: ${vision.water_leakage}
- Damage Observed: ${vision.visible_damage.join(", ")}
- Description: ${vision.raw_description}

Return ONLY valid JSON:
{
  "components": [
    { "name": "<material/service name>", "quantity": <number>, "unit": "<kg|sqm|hours|units|litre|trips>", "category": "<material|labor|equipment|transport>" }
  ],
  "confidence": <0.0 to 1.0>,
  "issue_summary": "<one-line summary of work required>"
}

Rules:
- Include ALL materials, labour hours, equipment, and transport needed
- Use realistic Indian market quantities
- Be specific (e.g. "bituminous macadam" not just "asphalt")
- Return ONLY valid JSON, no markdown`;
}

function buildPromptFromText(area: string, complaintType: string, description: string, estimatedImpact: string): string {
  return `You are a civil engineering procurement specialist for India.

Based on this infrastructure complaint, identify ALL required repair components.

Report Details:
- Location: ${area}
- Type: ${complaintType}
- Description: ${description}
- Estimated Impact: ${estimatedImpact}

Return ONLY valid JSON:
{
  "components": [
    { "name": "<material/service name>", "quantity": <number>, "unit": "<kg|sqm|hours|units|litre|trips>", "category": "<material|labor|equipment|transport>" }
  ],
  "confidence": <0.0 to 1.0>,
  "issue_summary": "<one-line summary of work required>"
}

Rules:
- Include ALL materials, labour hours, equipment, and transport needed
- Use realistic Indian market quantities
- Be specific (e.g. "bituminous macadam" not just "asphalt")
- Return ONLY valid JSON, no markdown`;
}

export async function extractComponentsFromVision(
  vision: VisionAnalysisResult,
  area: string,
  complaintType: string,
): Promise<ComponentExtractionResult> {
  const client = getClient();
  const prompt = buildPromptFromVision(vision, area, complaintType);
  log(`[component-extraction] Extracting from vision analysis (${vision.issue_type})`);

  const response = await client.models.generateContent({ model: "gemini-2.5-flash", contents: prompt });
  const raw = (response.text || "{}").replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(raw) as ComponentExtractionResult;
  log(`[component-extraction] Got ${parsed.components?.length ?? 0} components, confidence=${parsed.confidence}`);
  return parsed;
}

export async function extractComponentsFromText(
  area: string,
  complaintType: string,
  description: string,
  estimatedImpact: string,
): Promise<ComponentExtractionResult> {
  const client = getClient();
  const prompt = buildPromptFromText(area, complaintType, description, estimatedImpact);
  log(`[component-extraction] Extracting from text (${complaintType})`);

  const response = await client.models.generateContent({ model: "gemini-2.5-flash", contents: prompt });
  const raw = (response.text || "{}").replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(raw) as ComponentExtractionResult;
  log(`[component-extraction] Got ${parsed.components?.length ?? 0} components, confidence=${parsed.confidence}`);
  return parsed;
}
