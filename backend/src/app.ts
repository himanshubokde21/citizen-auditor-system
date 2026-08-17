import express from "express";
import { createServer } from "http";
import { requestLogger } from "./middlewares/logger.middleware";
import { errorHandler } from "./middlewares/error.middleware";
import { applySecurityMiddleware } from "./middlewares/security.middleware";
import { apiLimiter, aiLimiter, authLimiter } from "./middlewares/rate-limit.middleware";
import { cacheHeaders } from "./middlewares/cache-headers.middleware";
// import { yoga } from "./graphql";
import { registerAuthRoutes } from "./auth/routes";
import { seedDatabase } from "./db/seed";
import reportRouter from "./routes/report.router";
import bidRouter from "./routes/bid.router";
import adminRouter from "./routes/admin.router";
import transparencyRouter from "./routes/transparency.router";
import flagRouter from "./routes/flag.router";
import blockchainRouter from "./routes/blockchain.router";
import publicLedgerRouter from "./routes/public-ledger.router";
import costEstimationRouter from "./routes/cost-estimation.router";
import cookieParser from "cookie-parser"

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

export async function createApp() {
  const app = express();
  const httpServer = createServer(app);

  applySecurityMiddleware(app);

  app.use(express.json({
    limit: "10mb",
  }));

  app.use(cookieParser())

  app.use(express.urlencoded({ extended: false }));
  app.use(requestLogger);

  app.use("/api", apiLimiter);
  app.use("/api/auth/login", authLimiter);
  app.use("/api/auth/signup", authLimiter);
  app.use("/api/reports/generate", aiLimiter);
  app.use("/api/reports/translate", aiLimiter);

  registerAuthRoutes(app);

  app.use("/api/reports", reportRouter);
  app.use("/api/bids", bidRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/flags", flagRouter);
  app.use("/api/cost-estimation", aiLimiter, costEstimationRouter);

  app.use("/api/transparency", cacheHeaders(30), transparencyRouter);
  app.use("/api/public-ledger", cacheHeaders(30), publicLedgerRouter);
  app.use("/api/blockchain",   cacheHeaders(60), blockchainRouter); 

  // app.use(yoga);

  app.use(errorHandler);

  return { app, httpServer };
}
