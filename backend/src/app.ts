import express from "express";
import { createServer } from "http";
import { requestLogger } from "./middlewares/logger.middleware";
import { errorHandler } from "./middlewares/error.middleware";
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

  app.use(express.json({
    verify: (req, _res, buf) => { req.rawBody = buf; },
  }));
  app.use(express.urlencoded({ extended: false }));
  app.use(requestLogger);

  await seedDatabase();
  await setupAuth(app);
  registerAuthRoutes(app);

  // ── API Routes ──────────────────────────────────────────────────────────────
  app.use("/api/users",        userRouter);
  app.use("/api/reports",      reportRouter);
  app.use("/api/bids",         bidRouter);
  app.use("/api/admin",        adminRouter);
  app.use("/api/transparency", transparencyRouter);
  app.use("/api/flags",        flagRouter);
  app.use("/api/blockchain",       blockchainRouter);
  app.use("/api/cost-estimation",  costEstimationRouter);
  registerChatRoutes(app);

  app.use(errorHandler);

  return { app, httpServer };
}
