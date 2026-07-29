import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { eq } from "drizzle-orm";
import { db } from "../db/database";
import { users, type User } from "@shared/models/auth";
import { defaultDevUsers } from "./dev-users";
import type { UserRole } from "./dev-users";

const scrypt = promisify(scryptCallback);
const passwordKeyLength = 64;
const passwordHashPrefix = "scrypt";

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

export async function generateAuthToken(user: User): Promise<string> {
  return user.id;
}

export async function loginWithEmailPassword({ email, password, role }: AuthCredentials): Promise<User | null> {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (user && user.role === role && (await verifyPassword(password, user.password))) {
    return user;
  }

  const devUser = defaultDevUsers.find(
    (candidate) => candidate.email === email && candidate.password === password && candidate.role === role,
  );
  if (!devUser) return null;

  return ensureUser(devUser.email, devUser.password, devUser.role, devUser.id);
}

export async function signUpWithEmailPassword({ email, password, role }: AuthCredentials): Promise<User> {
  return ensureUser(email, password, role);
}

export async function getAuthUser(userId: string): Promise<User | undefined> {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  return user;
}

async function ensureUser(email: string, password: string, role: UserRole, preferredId?: string): Promise<User> {
  const [existingUser] = await db.select().from(users).where(eq(users.email, email));
  const passwordHash = await hashPassword(password);

  if (existingUser) {
    const [updatedUser] = await db
      .update(users)
      .set({ password: passwordHash, role })
      .where(eq(users.id, existingUser.id))
      .returning();
    return updatedUser;
  }

  const values = preferredId
    ? { id: preferredId, email, password: passwordHash, role }
    : { email, password: passwordHash, role };
  const [createdUser] = await db.insert(users).values(values).returning();
  return createdUser;
}
