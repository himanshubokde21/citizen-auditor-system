import helmet from "helmet";
import compression from "compression";
import type { Express } from "express";

export function applySecurityMiddleware(app: Express) {
  app.use(helmet({
    contentSecurityPolicy: false,       // Vite dev server uses inline scripts
    crossOriginEmbedderPolicy: false,   // Required for Replit iframe embedding
    frameguard: false,                  // Allow iframe embedding in Replit workspace
    hsts: false,                        // Replit proxy handles TLS — avoid HSTS conflicts
  }));

  app.use(compression());
}
