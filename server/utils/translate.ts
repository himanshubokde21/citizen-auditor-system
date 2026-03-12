import { GoogleGenAI } from "@google/genai";

export const SUPPORTED_LANGUAGES: Record<string, string> = {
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
  sd: "Sindhi",
  ks: "Kashmiri",
  mai: "Maithili",
  doi: "Dogri",
  kok: "Konkani",
  mni: "Manipuri",
  sat: "Santali",
  bo: "Bodo",
};

function getClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
    httpOptions: {
      apiVersion: "",
      baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
    },
  });
}

export function getLanguageName(code: string): string {
  return SUPPORTED_LANGUAGES[code] || code.toUpperCase();
}

export async function detectLanguage(text: string): Promise<string> {
  const client = getClient();

  try {
    const prompt = `You are a language detection expert specializing in Indian languages.

Detect the language of the following text. You MUST respond with ONLY the ISO 639-1 language code — nothing else, no punctuation, no explanation.

Supported codes: en, hi, mr, bn, ta, te, gu, kn, ml, pa, or, as, ur, ne, sa

If the text contains Indian script characters (Devanagari, Tamil script, Telugu script, Bengali script, etc.) it is NOT English. Identify the exact language.

Text: "${text.substring(0, 500)}"

Respond with ONLY the language code (e.g.: mr)`;

    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    const raw = (response.text || "en").trim().toLowerCase().replace(/[^a-z]/g, "").substring(0, 5);

    // Exact match first
    if (SUPPORTED_LANGUAGES[raw]) return raw;

    // 3-char codes (mai, doi, kok, mni, sat)
    const threeChar = raw.substring(0, 3);
    if (SUPPORTED_LANGUAGES[threeChar]) return threeChar;

    return "en";
  } catch {
    return "en";
  }
}

export async function translateText(
  text: string,
  targetLanguage: string = "English"
): Promise<string> {
  const client = getClient();

  try {
    const prompt = `You are a professional translator specializing in Indian languages.

Translate the following text into ${targetLanguage}.
- Respond with ONLY the translated text.
- Do NOT include quotation marks, explanations, or notes.
- Preserve the meaning, tone, and any proper nouns or place names.
- If the text is already in ${targetLanguage}, return it as-is.

Text to translate:
${text}`;

    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    return (response.text || text).trim();
  } catch {
    return text;
  }
}
