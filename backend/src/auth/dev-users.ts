import type { UserRole } from "@shared/models/user-profiles";

export type DevAuthUser = {
  id: string;
  role: UserRole;
  email: string;
  password: string;
};

export const defaultDevUsers: DevAuthUser[] = [
  { id: "dev-citizen", role: "citizen", email: "citizen@gmail.com", password: "citizen123" },
  { id: "dev-contractor", role: "contractor", email: "contractor@gmail.com", password: "auditor123" },
  { id: "dev-admin", role: "admin", email: "admin@gmail.com", password: "admin123" },
];
