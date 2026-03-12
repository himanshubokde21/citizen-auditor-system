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

// Reverse lookup: language name (lowercase) → code
const LANG_NAME_TO_CODE: Record<string, string> = Object.fromEntries(
  Object.entries(SUPPORTED_LANGUAGES).map(([code, name]) => [name.toLowerCase(), code])
);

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

// ─── Unicode Script Detection ─────────────────────────────────────────────────
// Detects the script family from Unicode ranges — 100% reliable without AI.
// Returns the language code if unambiguous, or a partial result for disambiguation.

type ScriptDetection =
  | { definite: true; code: string }
  | { definite: false; candidates: string[] }
  | null;

function detectScriptFromUnicode(text: string): ScriptDetection {
  const counts: Record<string, number> = {};

  for (const char of text) {
    const cp = char.codePointAt(0) ?? 0;

    if (cp >= 0x0900 && cp <= 0x097F) {
      counts["devanagari"] = (counts["devanagari"] || 0) + 1;   // hi / mr / ne / sa / mai / doi / kok
    } else if (cp >= 0x0980 && cp <= 0x09FF) {
      counts["bengali"] = (counts["bengali"] || 0) + 1;          // bn / as
    } else if (cp >= 0x0A00 && cp <= 0x0A7F) {
      counts["gurmukhi"] = (counts["gurmukhi"] || 0) + 1;        // pa
    } else if (cp >= 0x0A80 && cp <= 0x0AFF) {
      counts["gujarati"] = (counts["gujarati"] || 0) + 1;        // gu
    } else if (cp >= 0x0B00 && cp <= 0x0B7F) {
      counts["odia"] = (counts["odia"] || 0) + 1;                // or
    } else if (cp >= 0x0B80 && cp <= 0x0BFF) {
      counts["tamil"] = (counts["tamil"] || 0) + 1;              // ta
    } else if (cp >= 0x0C00 && cp <= 0x0C7F) {
      counts["telugu"] = (counts["telugu"] || 0) + 1;            // te
    } else if (cp >= 0x0C80 && cp <= 0x0CFF) {
      counts["kannada"] = (counts["kannada"] || 0) + 1;          // kn
    } else if (cp >= 0x0D00 && cp <= 0x0D7F) {
      counts["malayalam"] = (counts["malayalam"] || 0) + 1;      // ml
    } else if (cp >= 0x0600 && cp <= 0x06FF) {
      counts["arabic"] = (counts["arabic"] || 0) + 1;            // ur / ks / sd
    } else if (cp >= 0x0E00 && cp <= 0x0E7F) {
      counts["thai"] = (counts["thai"] || 0) + 1;
    }
  }

  const dominant = Object.entries(counts)
    .filter(([, n]) => n >= 3)  // at least 3 chars in script
    .sort(([, a], [, b]) => b - a)[0];

  if (!dominant) return null;

  const script = dominant[0];

  switch (script) {
    case "gurmukhi":  return { definite: true, code: "pa" };
    case "gujarati":  return { definite: true, code: "gu" };
    case "odia":      return { definite: true, code: "or" };
    case "tamil":     return { definite: true, code: "ta" };
    case "telugu":    return { definite: true, code: "te" };
    case "kannada":   return { definite: true, code: "kn" };
    case "malayalam": return { definite: true, code: "ml" };
    case "bengali":   return { definite: false, candidates: ["bn", "as"] };
    case "arabic":    return { definite: false, candidates: ["ur", "ks", "sd"] };
    case "devanagari":return { definite: false, candidates: ["hi", "mr", "ne", "sa", "mai", "doi", "kok"] };
    default:          return null;
  }
}

// ─── Parse Gemini language code response robustly ────────────────────────────
// Handles responses like: "hi", "Hindi", "The language is Hindi (hi)", etc.
function parseLanguageCode(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase();

  // Direct code match
  if (SUPPORTED_LANGUAGES[cleaned]) return cleaned;

  // 3-char code match (mai, kok, mni, sat, doi)
  const threeChar = cleaned.replace(/[^a-z]/g, "").substring(0, 3);
  if (SUPPORTED_LANGUAGES[threeChar]) return threeChar;

  // Language name match (e.g. "Hindi", "Marathi")
  if (LANG_NAME_TO_CODE[cleaned]) return LANG_NAME_TO_CODE[cleaned];

  // Search for any known code in parentheses: "Hindi (hi)"
  const parenMatch = cleaned.match(/\(([a-z]{2,3})\)/);
  if (parenMatch && SUPPORTED_LANGUAGES[parenMatch[1]]) return parenMatch[1];

  // Search for any known code as standalone word
  const words = cleaned.split(/\s+|[,;:\-_]/);
  for (const word of words) {
    if (SUPPORTED_LANGUAGES[word]) return word;
  }

  // Search for any language name as a word
  for (const word of words) {
    if (LANG_NAME_TO_CODE[word]) return LANG_NAME_TO_CODE[word];
  }

  return null;
}

// ─── Main Language Detection ──────────────────────────────────────────────────

export async function detectLanguage(text: string): Promise<string> {
  if (!text || !text.trim()) return "en";

  // Step 1: Unicode script detection (instant, 100% reliable)
  const scriptResult = detectScriptFromUnicode(text);

  if (scriptResult?.definite) {
    return scriptResult.code;
  }

  // If script is ambiguous (e.g. Devanagari → hi/mr/ne), use AI to narrow down
  const hintCandidates = scriptResult?.candidates ?? null;

  // Step 2: AI detection (with improved prompt and response parsing)
  const client = getClient();
  try {
    const candidateHint = hintCandidates
      ? `The script suggests the language is one of: ${hintCandidates.map(c => `${SUPPORTED_LANGUAGES[c]} (${c})`).join(", ")}. Pick the most likely one.`
      : "";

    const prompt = `You are a language identification expert specializing in Indian languages.

Identify the language of the following text.
${candidateHint}

Rules:
- Respond with ONLY the 2-3 letter ISO language code (e.g. hi, mr, bn, ta, te, gu, kn, ml, pa, or, ur, en).
- Do NOT write the language name, do NOT add any explanation, punctuation, or extra words.
- Just the code, nothing else.

Text: "${text.substring(0, 400)}"

Language code:`;

    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    const responseText = (response.text || "").trim();
    const parsed = parseLanguageCode(responseText);

    if (parsed) {
      // If we had script candidates, only accept an answer within those candidates
      if (hintCandidates && !hintCandidates.includes(parsed)) {
        return hintCandidates[0]; // default to first candidate (e.g. "hi" for Devanagari)
      }
      return parsed;
    }

    // If AI couldn't identify but we have script candidates, use the most common one
    if (hintCandidates) return hintCandidates[0];

    return "en";
  } catch {
    // If AI fails but we detected a script, fall back to most likely language
    if (hintCandidates) return hintCandidates[0];
    return "en";
  }
}

// ─── Check if text contains non-Latin characters ─────────────────────────────
// Quick check before trusting a cached "en" language code

export function hasNonLatinCharacters(text: string): boolean {
  for (const char of text) {
    const cp = char.codePointAt(0) ?? 0;
    if (cp > 0x024F) return true; // Beyond Latin Extended-B
  }
  return false;
}

// ─── Translation ──────────────────────────────────────────────────────────────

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
