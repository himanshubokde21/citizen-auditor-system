import type { Express } from "express";
import { getCurrentAuthUser, loginWithEmailPassword, signUpWithEmailPassword, signOutUser } from "./auth.service";
import { isAuthenticated } from "../middlewares/auth.middleware";

export function registerAuthRoutes(app: Express) {
  app.get(
      "/api/auth/user",
      isAuthenticated,
      getCurrentAuthUser
    );

  app.post(
      "/api/auth/login",
      loginWithEmailPassword
    );

  app.post(
      "/api/auth/signup", 
      signUpWithEmailPassword
  );

  app.post(
      "/api/logout",
      isAuthenticated,
      signOutUser
  );

};
