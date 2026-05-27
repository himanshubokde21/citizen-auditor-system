// Re-export user-related schema from the shared module
export { userProfiles, userRoles, zUserRole, insertUserProfileSchema } from "@shared/schema";
export { users } from "@shared/models/auth";

export type { UserProfile, InsertUserProfile } from "@shared/schema";
