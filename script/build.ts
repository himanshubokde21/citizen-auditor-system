import { build as esbuild } from "esbuild";
import { build as viteBuild } from "vite";
import { rm, readFile } from "fs/promises";
import path from "path";

const rootDir = path.resolve(import.meta.dirname, "..");

// server deps to bundle to reduce openat(2) syscalls
// which helps cold start times
const allowlist = [
  "@google/generative-ai",
  "@google/genai",
  "axios",
  "connect-pg-simple",
  "cors",
  "date-fns",
  "drizzle-orm",
  "drizzle-zod",
  "express",
  "express-rate-limit",
  "express-session",
  "jsonwebtoken",
  "memorystore",
  "multer",
  "nanoid",
  "nodemailer",
  "passport",
  "passport-local",
  "pg",
  "stripe",
  "uuid",
  "ws",
  "xlsx",
  "zod",
  "zod-validation-error",
];

async function buildAll() {
  await rm(path.resolve(rootDir, "dist"), { recursive: true, force: true });

  console.log("building client...");
  await viteBuild({
    configFile: path.resolve(rootDir, "vite.config.ts"),
  });

  console.log("building server...");
  const pkg = JSON.parse(await readFile(path.resolve(rootDir, "package.json"), "utf-8"));
  const allDeps = [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ];
  const externals = allDeps.filter((dep) => !allowlist.includes(dep));

  const alias = {
    "@": path.resolve(rootDir, "frontend/src"),
    "@backend": path.resolve(rootDir, "backend/src"),
    "@shared": path.resolve(rootDir, "shared"),
  };

  await esbuild({
    entryPoints: [path.resolve(rootDir, "backend/src/index.ts")],
    platform: "node",
    bundle: true,
    format: "cjs",
    outfile: path.resolve(rootDir, "dist/index.cjs"),
    alias,
    define: {
      "process.env.NODE_ENV": '"production"',
      "import.meta.dirname": "__dirname",
      "import.meta.filename": "__filename",
    },
    minify: true,
    external: externals,
    logLevel: "info",
  });

  console.log("building vercel serverless function...");
  await esbuild({
    entryPoints: [path.resolve(rootDir, "backend/src/vercel.ts")],
    platform: "node",
    bundle: true,
    format: "cjs",
    outfile: path.resolve(rootDir, "api/index.js"),
    alias,
    define: {
      "process.env.NODE_ENV": '"production"',
      "import.meta.dirname": "__dirname",
      "import.meta.filename": "__filename",
    },
    minify: false,
    external: externals,
    logLevel: "info",
  });
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
