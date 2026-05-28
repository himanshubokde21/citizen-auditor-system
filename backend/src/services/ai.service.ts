import { GoogleGenAI } from "@google/genai";

// Single dedicated key for report generation and text-based estimation
function getClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.COMPONENT_EXTRACTION_API || process.env.GOOGLE_API_KEY,
  });
}

export type GenerateContentParams = {
  model: string;
  contents: string;
};

export async function generateContent(params: GenerateContentParams): Promise<{ text: string | null }> {
  const client = getClient();
  const response = await client.models.generateContent({
    model: params.model,
    contents: params.contents,
  });
  return { text: response.text ?? null };
}
