import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { eq } from "drizzle-orm";
import { db } from "../db/database";
import { users, type User } from "@shared/models/auth";
import type { UserRole } from "./dev-users";
import { userRoles } from "./dev-users";
import { z } from "zod";
import { ApiError } from "../utils/ApiError.util";
import { ApiResponse } from "../utils/ApiResponse.util";
import { Request, Response } from "express";
import { cache, TTL } from "../cache/redis";
import { AsyncHandler } from "../utils/Asynchandler.util";
import { log } from "../utils/logger.util";

const scrypt = promisify(scryptCallback);
const passwordKeyLength = 64;
const passwordHashPrefix = "scrypt";
const authCookie = "auth_user";

const authBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  role: z.enum(userRoles),
});

export type AuthCredentials = {
  email: string;
  password: string;
  role: UserRole;
};

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scrypt(password, salt, passwordKeyLength)) as Buffer;
  return `${passwordHashPrefix}:${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password: string, passwordHash: string | null): Promise<boolean> {
  if (!passwordHash) return false;

  const [scheme, salt, storedKey] = passwordHash.split(":");
  if (scheme !== passwordHashPrefix || !salt || !storedKey) return false;

  const storedKeyBuffer = Buffer.from(storedKey, "hex");
  const derivedKey = (await scrypt(password, salt, storedKeyBuffer.length)) as Buffer;

  return storedKeyBuffer.length === derivedKey.length && timingSafeEqual(storedKeyBuffer, derivedKey);
}

export function generateAuthToken(): string {
  const sessionName = "redis_session";
  const sessionCode = randomBytes(8).toString("hex");
  const sessionId = sessionName + ":" + sessionCode;
  return sessionId;
}

export async function getAuthUser(userId: string): Promise<User | undefined> {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    return user;
  } catch (err) {
    log(`[auth] Failed to get auth user: ${err instanceof Error ? err.message : String(err)}`);
    throw new ApiError(503, "Database temporarily unavailable. Please try again.");
  }
}

export async function createUserSession(sessionId: string, userId: string): Promise<boolean> {
  try {
    await cache.set(sessionId, userId, TTL.THREE_DAYS)
    return true
  } catch (error) {
    log(`[auth] Failed to create session: ${error instanceof Error ? error.message : String(error)}`);
    return false
  }
}

function getSessionToken(req: Request): string | undefined {
  const cookieHeader = req.headers.cookie ?? "";
  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((cookie) => {
      const [key, ...value] = cookie.trim().split("=");
      return [key, decodeURIComponent(value.join("="))];
    }).filter(([key]) => key),
  );

  const token = cookies[authCookie] || req.header("Authorization")?.replace("Bearer ", "");
  return token?.trim() || undefined;
}

export async function getAuthUserId(req: Request): Promise<string | undefined> {
  const sessionId = getSessionToken(req);
  if (!sessionId) return undefined;

  const userId = await cache.get<string>(sessionId);
  return userId ?? undefined;
}

export function setAuthCookie(res: Response, sessionId: string) {
  res.cookie(authCookie, sessionId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(authCookie, { path: "/" });
}

export const  loginWithEmailPassword = AsyncHandler(async (req: Request, res: Response): Promise<Response> => {
  console.log("1: querying user");

  const parsed = authBodySchema.safeParse(req.body);

  if (!parsed.success) throw new ApiError(400, "Invalid fields");

  let user;
  try {
    [user] = await db.select().from(users).where(eq(users.email, parsed.data.email));
  } catch (err) {
    log(`[auth] Initial user query failed (${err instanceof Error ? err.message : String(err)}), retrying connection...`);
    try {
      [user] = await db.select().from(users).where(eq(users.email, parsed.data.email));
    } catch (retryErr) {
      log(`[auth] Database query retry failed: ${retryErr instanceof Error ? retryErr.message : String(retryErr)}`);
      throw new ApiError(503, "Database connection error. Please try again later.");
    }
  }

  console.log("2: user query successful");

  if (!user || user.role !== parsed.data.role || !(await verifyPassword(parsed.data.password, user.password))) {
    throw new ApiError(401, "Invalid credentials");
  }

  console.log("3: credentials verified");

  const sessionId = generateAuthToken();

  if (!(await createUserSession(sessionId, user.id))) throw new ApiError(500, "Failed to create session");
  console.log("4: session created");
  setAuthCookie(res, sessionId);
  console.log("5: cookie set");

  return res.status(200).json(user);
})

export const signUpWithEmailPassword = AsyncHandler(async (req: Request, res: Response): Promise<Response> => {
  const parsed = authBodySchema.safeParse(req.body);
  if (!parsed.success) throw new ApiError(400, "Invalid fields");

  const [existingUser] = await db.select().from(users).where(eq(users.email, parsed.data.email));
  if (existingUser) throw new ApiError(400, "User already exsist");

  const hashedPassword = await hashPassword(parsed.data.password) as string;
  
  const [user] = await db.insert(users).values({
    email: parsed.data.email,
    password: hashedPassword,
    role: parsed.data.role,
  }).returning()
  
  if (!user) throw new ApiError(500, "failed to create user");

  const sessionId = generateAuthToken() as string;
  if (!(await createUserSession(sessionId, user.id))) throw new ApiError(500, "Failed to create session")
  setAuthCookie(res, sessionId);
  return res.status(201).json(user);
})

export const getCurrentAuthUser = AsyncHandler(async (req: Request, res: Response): Promise<Response> => {
  if (!req.users) throw new ApiError(401, "Unauthorized");
  return res.status(200).json(req.users);
});

export const signOutUser = AsyncHandler(async (req: Request, res: Response): Promise<Response> => {
  const sessionId = getSessionToken(req);
  if (sessionId) {
    try {
      await cache.del(sessionId);
    } catch (err) {
      log(`[auth] Failed to delete session: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  clearAuthCookie(res);

  return res
  .status(200)
  .json(
    new ApiResponse(200, {}, "successfully logged out")
  )
})

