import rateLimit from "express-rate-limit";

// ─── General API rate limit (all authenticated routes) ───────────────────────
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,       // 1 minute window
  max: 120,                   // 120 req/min per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests — please slow down." },
  skip: (req) => req.path === "/api/blockchain/verify", // public read-only, no limit
});

// ─── Strict limit for AI / cost-estimation endpoints ─────────────────────────
export const aiLimiter = rateLimit({
  windowMs: 60 * 1000,       // 1 minute window
  max: 10,                    // 10 AI calls/min per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "AI request limit reached — wait a moment before retrying." },
});

// ─── Auth endpoints ───────────────────────────────────────────────────────────
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minute window
  max: 30,                    // 30 login/callback attempts
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many authentication attempts — try again later." },
});
