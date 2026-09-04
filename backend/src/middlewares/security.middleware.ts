import helmet from "helmet";
// @ts-ignore
import compression from "compression";
import type { Express } from "express";

export function applySecurityMiddleware(app: Express) {
  app.use(helmet({
    contentSecurityPolicy: false,       // Vite dev server uses inline scripts
    crossOriginEmbedderPolicy: false,
    frameguard: false,
    hsts: false,
  }));

  app.use(compression());
}
