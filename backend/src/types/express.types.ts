import { users } from "../db/schemas/user.schema"


export type AuthenticatedUser = Pick<
    typeof users.$inferSelect,
    "id" | "email" | "password" | "firstName" | "lastName" | "profileImageUrl" | "createdAt" | "updatedAt"
>

declare global{
    namespace Express{
        interface Request{
            users?: AuthenticatedUser
        }
    }
}