import { GoogleGenerativeAI } from "@google/generative-ai";
import { Buffer } from "node:buffer";
import { spawn } from "child_process";
import { writeFile, unlink, readFile } from "fs/promises";
import { randomUUID } from "crypto";
import { tmpdir } from "os";
import { join } from "path";

/**
 * Gemini AI Client using Google AI Studio API
 */
export const ai = new GoogleGenerativeAI({
  apiKey: process.env.GOOGLE_API_KEY!,
});

export default ai;

export type AudioFormat = "wav" | "mp3" | "webm" | "mp4" | "ogg" | "unknown";

/**
 * Detect audio format
 */
export function detectAudioFormat(buffer: Buffer): AudioFormat {
  if (buffer.length < 12) return "unknown";

  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46
  )
    return "wav";

  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  )
    return "webm";

  if (
    (buffer[0] === 0xff &&
      (buffer[1] === 0xfb || buffer[1] === 0xfa || buffer[1] === 0xf3)) ||
    (buffer[0] === 0x49 && buffer[1] === 0x44 && buffer[2] === 0x33)
  )
    return "mp3";

  if (
    buffer[4] === 0x66 &&
    buffer[5] === 0x74 &&
    buffer[6] === 0x79 &&
    buffer[7] === 0x70
  )
    return "mp4";

  if (
    buffer[0] === 0x4f &&
    buffer[1] === 0x67 &&
    buffer[2] === 0x67 &&
    buffer[3] === 0x53
  )
    return "ogg";

  return "unknown";
}

/**
 * Convert audio/video to WAV using ffmpeg
 */
export async function convertToWav(audioBuffer: Buffer): Promise<Buffer> {
  const inputPath = join(tmpdir(), `input-${randomUUID()}`);
  const outputPath = join(tmpdir(), `output-${randomUUID()}.wav`);

  try {
    await writeFile(inputPath, audioBuffer);

    await new Promise<void>((resolve, reject) => {
      const ffmpeg = spawn("ffmpeg", [
        "-i",
        inputPath,
        "-acodec",
        "pcm_s16le",
        "-ar",
        "16000",
        "-ac",
        "1",
        outputPath,
      ]);

      ffmpeg.on("close", (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`ffmpeg exited with code ${code}`));
        }
      });

      ffmpeg.on("error", (err) => {
        reject(err);
      });
    });

    const result = await readFile(outputPath);
    return result;
  } finally {
    try {
      await unlink(inputPath);
      await unlink(outputPath);
    } catch {
      // Ignore cleanup errors
    }
  }
}

/**
 * Ensure audio is in WAV format compatible with Gemini
 */
export async function ensureCompatibleFormat(
  audioBuffer: Buffer
): Promise<{ buffer: Buffer; format: AudioFormat }> {
  const format = detectAudioFormat(audioBuffer);

  if (format === "wav") {
    return { buffer: audioBuffer, format };
  }

  const convertedBuffer = await convertToWav(audioBuffer);
  return { buffer: convertedBuffer, format: "wav" };
}

/**
 * Convert text to speech using Gemini
 * Note: Gemini doesn't have native TTS, but can work with audio input/output
 */
export async function textToSpeech(text: string): Promise<Buffer> {
  throw new Error(
    "Gemini doesn't support text-to-speech generation. Consider using a dedicated TTS API."
  );
}

/**
 * Convert text to speech with streaming
 */
export async function textToSpeechStream(text: string) {
  throw new Error(
    "Gemini doesn't support text-to-speech generation. Consider using a dedicated TTS API."
  );
}

/**
 * Transcribe audio using Gemini
 */
export async function speechToText(
  audioBuffer: Buffer,
  format: AudioFormat = "wav"
): Promise<string> {
  try {
    const model = ai.getGenerativeModel({ model: "gemini-2.0-flash" });

    const base64Audio = audioBuffer.toString("base64");
    const mimeType = format === "wav" ? "audio/wav" : "audio/mpeg";

    const result = await model.generateContent([
      {
        inlineData: {
          data: base64Audio,
          mimeType,
        },
      },
      {
        text: "Please transcribe this audio accurately. Return only the transcription text.",
      },
    ]);

    return result.response.text() || "";
  } catch (error) {
    console.error("Error transcribing audio:", error);
    throw error;
  }
}

/**
 * Transcribe audio with streaming (for Gemini, returns promise of full text)
 */
export async function speechToTextStream(
  audioBuffer: Buffer,
  format: AudioFormat = "wav"
): Promise<string> {
  return speechToText(audioBuffer, format);
}

/**
 * Voice chat: transcribe audio, get response, optionally generate audio
 */
export async function voiceChat(
  audioBuffer: Buffer,
  context?: string
): Promise<string> {
  try {
    const model = ai.getGenerativeModel({ model: "gemini-2.0-flash" });
    const { buffer: wavBuffer } = await ensureCompatibleFormat(audioBuffer);
    const base64Audio = wavBuffer.toString("base64");

    const result = await model.generateContent([
      {
        inlineData: {
          data: base64Audio,
          mimeType: "audio/wav",
        },
      },
      {
        text: context || "Please respond naturally to this audio message.",
      },
    ]);

    return result.response.text() || "";
  } catch (error) {
    console.error("Error in voice chat:", error);
    throw error;
  }
}

/**
 * Voice chat with streaming response
 */
export async function voiceChatStream(
  audioBuffer: Buffer,
  context?: string
): Promise<string> {
  return voiceChat(audioBuffer, context);
}
