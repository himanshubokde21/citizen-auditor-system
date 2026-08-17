import { useQuery } from "@tanstack/react-query";
import { AUTH_USER_QUERY_KEY, fetchAuthUser } from "@/hooks/use-auth";
import type { User } from "@shared/models/auth";


export function useCurrentUser() {
  return useQuery<User | null, Error, { user: User; profile: User } | null>({
    queryKey: AUTH_USER_QUERY_KEY,
    queryFn: fetchAuthUser,
    enabled: false,
    retry: false,
    staleTime: Infinity,
    select: (user) => user ? { user, profile: user } : null,
  });
}
