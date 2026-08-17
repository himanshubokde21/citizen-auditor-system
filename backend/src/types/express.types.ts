import type { User } from "@shared/models/auth";

export type AuthenticatedUser = User

declare global{
    namespace Express{
        interface Request{
            users?: AuthenticatedUser
        }
    }
}