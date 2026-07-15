import express from "express";
import { createServer } from "http";
import { requestLogger } from "./middlewares/logger.middleware";
import { errorHandler } from "./middlewares/error.middleware";
import { applySecurityMiddleware } from "./middlewares/security.middleware";
import { apiLimiter, aiLimiter, authLimiter } from "./middlewares/rate-limit.middleware";
import { cacheHeaders } from "./middlewares/cache-headers.middleware";
import { yoga } from "./graphql";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";
import { registerChatRoutes } from "./replit_integrations/chat";
import { seedDatabase } from "./db/seed";
import userRouter from "./routes/user.router";
import reportRouter from "./routes/report.router";
import bidRouter from "./routes/bid.router";
import adminRouter from "./routes/admin.router";
import transparencyRouter from "./routes/transparency.router";
import flagRouter from "./routes/flag.router";
import blockchainRouter from "./routes/blockchain.router";
import costEstimationRouter from "./routes/cost-estimation.router";

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

export async function createApp() {
  const app = express();
  const httpServer = createServer(app);

  // ── Security & Compression ───────────────────────────────────────────────────
  applySecurityMiddleware(app);

  app.use(express.json({
    limit: "10mb", // allow image uploads via base64
    verify: (req, _res, buf) => { req.rawBody = buf; },
  }));
  app.use(express.urlencoded({ extended: false }));
  app.use(requestLogger);

  // ── Rate limiting ────────────────────────────────────────────────────────────
  app.use("/api", apiLimiter);
  app.use("/api/login", authLimiter);
  app.use("/api/callback", authLimiter);
  app.use("/api/cost-estimation", aiLimiter);
  app.use("/api/reports/generate", aiLimiter);
  app.use("/api/reports/translate", aiLimiter);

  // ── Auth ─────────────────────────────────────────────────────────────────────
  await seedDatabase();
  await setupAuth(app);
  registerAuthRoutes(app);

  // ── API Routes ───────────────────────────────────────────────────────────────
  app.use("/api/users",        userRouter);
  app.use("/api/reports",      reportRouter);
  app.use("/api/bids",         bidRouter);
  app.use("/api/admin",        adminRouter);
  app.use("/api/flags",        flagRouter);

  // Cache-Control headers for public read-heavy routes (30s browser cache)
  app.use("/api/transparency", cacheHeaders(30), transparencyRouter);
  app.use("/api/blockchain",   cacheHeaders(60), blockchainRouter);

  app.use("/api/cost-estimation", costEstimationRouter);
  registerChatRoutes(app);

  // ── GraphQL endpoint ─────────────────────────────────────────────────────────
  // Exposes reports, transparency, blockchain, flags via a single flexible query.
  // GraphiQL playground available at /graphql in development.
  app.use("/graphql", yoga);

  app.use(errorHandler);

  return { app, httpServer };
}
