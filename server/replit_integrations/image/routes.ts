import type { Express, Request, Response } from "express";
import { ai } from "./client";

export function registerImageRoutes(app: Express): void {
  app.post("/api/generate-image", async (req: Request, res: Response) => {
    try {
      const { prompt } = req.body;

      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      // Note: Google Gemini API doesn't support image generation
      // This route accepts the prompt and returns a message indicating the limitation
      // For actual image generation, consider using a dedicated image generation API
      
      res.status(501).json({ 
        error: "Image generation is not supported by Gemini API",
        message: "Gemini currently supports text, audio, and video analysis, but not image generation",
        suggestion: "Consider using a dedicated image generation service like DALL-E, Midjourney, or Stable Diffusion"
      });
    } catch (error) {
      console.error("Error in image endpoint:", error);
      res.status(500).json({ error: "Failed to process image request" });
    }
  });
}

