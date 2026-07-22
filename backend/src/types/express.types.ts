import { users } from "../db/schemas/user.schema"


type AuthenticatedUser = Pick<
    typeof users.$inferSelect,
    "id" | "email" | "firstName" | "lastName" | "profileImageUrl" | "createdAt" | "updatedAt"
>

declare global{
    namespace Express{
        interface Request{
            users?: AuthenticatedUser
        }
    }
}