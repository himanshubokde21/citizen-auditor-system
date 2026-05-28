import { GoogleGenAI } from "@google/genai";

const API_KEYS = [
  process.env.COMPONENT_EXTRACTION_API_1,
  process.env.COMPONENT_EXTRACTION_API_2,
  process.env.COMPONENT_EXTRACTION_API_3,
].filter(Boolean) as string[];

if (API_KEYS.length === 0) {
  console.warn("[ai.service] No COMPONENT_EXTRACTION_API keys found — falling back to GOOGLE_API_KEY");
}

// Track the index of the currently active key
let currentKeyIndex = 0;

function getClient(keyIndex: number): GoogleGenAI {
  const key = API_KEYS[keyIndex] ?? process.env.GOOGLE_API_KEY;
  return new GoogleGenAI({ apiKey: key });
}

function isQuotaError(err: unknown): boolean {
  if (!err) return false;
  const msg = String((err as any)?.message ?? "").toLowerCase();
  const status = (err as any)?.status ?? (err as any)?.statusCode ?? 0;
  return (
    status === 429 ||
    msg.includes("quota") ||
    msg.includes("rate limit") ||
    msg.includes("resource_exhausted") ||
    msg.includes("too many requests") ||
    msg.includes("exceeded")
  );
}

export type GenerateContentParams = {
  model: string;
  contents: string;
};

/**
 * Calls Gemini generateContent with automatic sequential key rotation.
 * When the active key is exhausted it advances to the next key and retries.
 * All three COMPONENT_EXTRACTION_API keys are tried before giving up.
 */
export async function generateContent(params: GenerateContentParams): Promise<{ text: string | null }> {
  const totalKeys = API_KEYS.length || 1;

  for (let attempt = 0; attempt < totalKeys; attempt++) {
    const keyIndex = (currentKeyIndex + attempt) % (API_KEYS.length || 1);
    const client = getClient(keyIndex);

    try {
      const response = await client.models.generateContent({
        model: params.model,
        contents: params.contents,
      });

      // Success — lock in this key for future calls
      currentKeyIndex = keyIndex;
      return { text: response.text ?? null };
    } catch (err) {
      if (isQuotaError(err)) {
        const nextIndex = (keyIndex + 1) % (API_KEYS.length || 1);
        console.warn(
          `[ai.service] Key ${keyIndex + 1} (COMPONENT_EXTRACTION_API_${keyIndex + 1}) quota exhausted — switching to key ${nextIndex + 1}`
        );
        currentKeyIndex = nextIndex;
        continue;
      }
      // Non-quota error — rethrow immediately
      throw err;
    }
  }

  throw new Error("[ai.service] All COMPONENT_EXTRACTION_API keys exhausted. Please check your quota.");
}
