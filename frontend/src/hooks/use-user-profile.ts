import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AUTH_USER_QUERY_KEY, fetchAuthUser } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import type { User } from "@shared/models/auth";

// We need to define the type for the updateRole input manually or import
const updateRoleSchema = z.object({ role: z.enum(['citizen', 'contractor', 'admin']) });
type UpdateRoleInput = z.infer<typeof updateRoleSchema>;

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

export function useUpdateRole() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: UpdateRoleInput) => {
      throw new Error("Role updates are not supported by the current backend API. Please sign in with the desired role.");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AUTH_USER_QUERY_KEY });
      toast({ title: "Profile Updated", description: "Your role has been set." });
    },
    onError: (err) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  });
}
