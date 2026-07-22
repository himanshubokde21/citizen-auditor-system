import { eq } from "drizzle-orm";
import { db } from "../db/database";
import { users, type User } from "@shared/models/auth";
import { userProfiles, type UserRole } from "@shared/models/user-profiles";
import { defaultDevUsers } from "./dev-users";

export type AuthCredentials = {
  email: string;
  password: string;
  role: UserRole;
};

export async function hashPassword(_password: string): Promise<string> {
  throw new Error("Password hashing business logic is not implemented yet.");
}

export async function verifyPassword(_password: string, _passwordHash: string): Promise<boolean> {
  throw new Error("Password verification business logic is not implemented yet.");
}

export async function generateAuthToken(_user: User): Promise<string> {
  throw new Error("JWT/session generation business logic is not implemented yet.");
}

export async function loginWithEmailPassword({ email, password, role }: AuthCredentials): Promise<User | null> {
  const devUser = defaultDevUsers.find((user) => user.email === email && user.password === password && user.role === role);
  if (!devUser) return null;
  return ensureDevelopmentUser(devUser.email, devUser.role, devUser.id);
}

export async function signUpWithEmailPassword({ email, role }: AuthCredentials): Promise<User> {
  return ensureDevelopmentUser(email, role);
}

export async function getAuthUser(userId: string): Promise<User | undefined> {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  return user;
}

async function ensureDevelopmentUser(email: string, role: UserRole, preferredId?: string): Promise<User> {
  const [existingUser] = await db.select().from(users).where(eq(users.email, email));
  const user = existingUser ?? (await db.insert(users).values({ id: preferredId, email, password: "" }).returning())[0];

  const [existingProfile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, user.id));
  if (existingProfile) {
    await db.update(userProfiles).set({ role }).where(eq(userProfiles.userId, user.id));
  } else {
    await db.insert(userProfiles).values({ userId: user.id, role });
  }

  return user;
}
