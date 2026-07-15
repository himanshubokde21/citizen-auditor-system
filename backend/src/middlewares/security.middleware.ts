import helmet from "helmet";
import compression from "compression";
import type { Express } from "express";

export function applySecurityMiddleware(app: Express) {
  // Helmet sets secure HTTP headers
  app.use(helmet({
    contentSecurityPolicy: false, // Vite dev server uses inline scripts
    crossOriginEmbedderPolicy: false,
  }));

  // Gzip all responses > 1 KB
  app.use(compression());
}
