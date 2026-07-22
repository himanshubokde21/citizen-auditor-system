import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@shared/models/auth";
import type { UserRole } from "@shared/models/user-profiles";

type AuthPayload = {
  email: string;
  password: string;
  role: UserRole;
};

async function fetchUser(): Promise<User | null> {
  const response = await fetch("/api/auth/user", { credentials: "include" });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`${response.status}: ${response.statusText}`);
  return response.json();
}

async function submitAuth(path: string, payload: AuthPayload): Promise<User> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error(`${response.status}: ${(await response.json()).message ?? response.statusText}`);
  return response.json();
}

async function logout(): Promise<void> {
  await fetch("/api/logout", { method: "POST", credentials: "include" });
}

export function useAuth() {
  const queryClient = useQueryClient();
  const { data: user, isLoading } = useQuery<User | null>({
    queryKey: ["/api/auth/user"],
    queryFn: fetchUser,
    retry: false,
    staleTime: 1000 * 60 * 5,
  });

  const loginMutation = useMutation({
    mutationFn: (payload: AuthPayload) => submitAuth("/api/auth/login", payload),
    onSuccess: (user) => queryClient.setQueryData(["/api/auth/user"], user),
  });

  const signUpMutation = useMutation({
    mutationFn: (payload: AuthPayload) => submitAuth("/api/auth/signup", payload),
    onSuccess: (user) => queryClient.setQueryData(["/api/auth/user"], user),
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => queryClient.setQueryData(["/api/auth/user"], null),
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    login: loginMutation.mutate,
    signUp: signUpMutation.mutate,
    authError: loginMutation.error ?? signUpMutation.error,
    isSubmittingAuth: loginMutation.isPending || signUpMutation.isPending,
    logout: logoutMutation.mutate,
    isLoggingOut: logoutMutation.isPending,
  };
}
