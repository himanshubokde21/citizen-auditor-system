import { db } from "../../db/database";
import { userProfiles } from "@shared/models/user-profiles";
import { eq } from "drizzle-orm";
import type { UserProfile } from "@shared/models/user-profiles";

export async function getUserProfile(userId: string): Promise<UserProfile | undefined> {
  const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId));
  return profile;
}

export async function setUserProfileRole(userId: string, role: string): Promise<UserProfile> {
  const [existing] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId));
  if (existing) {
    const [profile] = await db.update(userProfiles).set({ role }).where(eq(userProfiles.userId, userId)).returning();
    return profile;
  }
  const [profile] = await db.insert(userProfiles).values({ userId, role }).returning();
  return profile;
}

export async function clearUserProfileRole(userId: string): Promise<void> {
  await db.delete(userProfiles).where(eq(userProfiles.userId, userId));
}
