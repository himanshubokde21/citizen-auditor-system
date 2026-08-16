import { UserRoleEnum } from "@shared/schema";

export const userRoles = UserRoleEnum.enumValues;

export type UserRole = (typeof userRoles)[number];

export type DevAuthUser = {
  id: string;
  role: UserRole;
  email: string;
  password: string;
};

export const defaultDevUsers: DevAuthUser[] = [
  { id: "11111111-1111-4111-8111-111111111111", role: "citizen",    email: "citizen@gmail.com",    password: "citizen123" },
  { id: "22222222-2222-4222-8222-222222222222", role: "contractor", email: "contractor@gmail.com", password: "auditor123" },
  { id: "33333333-3333-4333-8333-333333333333", role: "admin",      email: "admin@gmail.com",      password: "admin123" },
];
