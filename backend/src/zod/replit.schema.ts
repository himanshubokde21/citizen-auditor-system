import { z } from "zod";
import { uuidSchema } from "./common.schema";

export const conversationParamsSchema = z.object({ id: uuidSchema });
export const createConversationBodySchema = z.object({ title: z.string().trim().optional() }).passthrough();
export const sendMessageBodySchema = z.object({ content: z.string().trim().min(1, "content is required") }).passthrough();
export const sendAudioMessageBodySchema = z.object({
  audio: z.string().min(1, "Audio data (base64) is required"),
  voice: z.string().optional().default("alloy"),
}).passthrough();
export const generateImageBodySchema = z.object({ prompt: z.string().trim().min(1, "Prompt is required") });
