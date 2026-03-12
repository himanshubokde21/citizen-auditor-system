import { GoogleGenAI } from "@google/genai";

const SUPPORTED_LANGUAGES: Record<string, string> = {
  en: "English",
  hi: "Hindi",
  mr: "Marathi",
  bn: "Bengali",
  ta: "Tamil",
  te: "Telugu",
  gu: "Gujarati",
  kn: "Kannada",
  ml: "Malayalam",
  pa: "Punjabi",
  or: "Odia",
  as: "Assamese",
  ur: "Urdu",
  ne: "Nepali",
  sa: "Sanskrit",
};

let geminiClient: GoogleGenAI | null = null;

function getClient(): GoogleGenAI | null {
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
      httpOptions: {
        apiVersion: "",
        baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
      },
    });
  }
  return geminiClient;
}

export async function detectLanguage(text: string): Promise<string> {
  const client = getClient();
  if (!client) return "en";

  try {
    const prompt = `Detect the language of the following text and respond ONLY with the ISO 639-1 language code (e.g., "en", "hi", "mr", "bn", "ta", "te", "gu", "kn", "ml", "pa", "ur"). No explanation, just the code.

Text: "${text.substring(0, 300)}"`;

    const response = await client.models.generateContent({
      model: "gemini-1.5-flash",
      contents: prompt,
    });

    const code = (response.text || "en").trim().toLowerCase().replace(/[^a-z]/g, "");
    return SUPPORTED_LANGUAGES[code] ? code : "en";
  } catch {
    return "en";
  }
}

export async function translateText(
  text: string,
  targetLanguage: string = "English"
): Promise<string> {
  const client = getClient();
  if (!client) return text;

  try {
    const prompt = `Translate the following text to ${targetLanguage}. Respond ONLY with the translated text, no explanation or quotation marks.

Text: "${text}"`;

    const response = await client.models.generateContent({
      model: "gemini-1.5-flash",
      contents: prompt,
    });

    return (response.text || text).trim();
  } catch {
    return text;
  }
}

export { SUPPORTED_LANGUAGES };
