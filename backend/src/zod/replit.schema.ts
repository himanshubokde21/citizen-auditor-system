import { z } from "zod";

export const conversationParamsSchema = z.object({ id: z.string().regex(/^\d+$/, "Invalid id") });
export const createConversationBodySchema = z.object({ title: z.string().optional() }).passthrough();
export const sendMessageBodySchema = z.object({ content: z.string() }).passthrough();
export const sendAudioMessageBodySchema = z.object({
  audio: z.string().min(1, "Audio data (base64) is required"),
  voice: z.string().optional().default("alloy"),
}).passthrough();
export const generateImageBodySchema = z.object({ prompt: z.string().min(1, "Prompt is required") });
