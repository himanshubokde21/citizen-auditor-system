import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@shared/models/auth";
import { useLocation } from "wouter";

const AUTH_SESSION_RESTORE_KEY = "civic-audit:has-auth-session";
export const AUTH_USER_QUERY_KEY = ["/api/auth/user"] as const;

export function hasStoredAuthSession() {
  return typeof window !== "undefined" && window.localStorage.getItem(AUTH_SESSION_RESTORE_KEY) === "true";
}

function rememberAuthSession() {
  if (typeof window !== "undefined") window.localStorage.setItem(AUTH_SESSION_RESTORE_KEY, "true");
}

function forgetAuthSession() {
  if (typeof window !== "undefined") window.localStorage.removeItem(AUTH_SESSION_RESTORE_KEY);
}

type AuthPayload = {
  email: string;
  password: string;
  role: User["role"];
};

export async function fetchAuthUser(): Promise<User | null> {
  const response = await fetch("/api/auth/user", { credentials: "include" });
  if (response.status === 401) {
    forgetAuthSession();
    return null;
  }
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

export function useAuth({ restoreSession = false }: { restoreSession?: boolean } = {}) {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { data: user, isLoading } = useQuery<User | null>({
    queryKey: AUTH_USER_QUERY_KEY,
    queryFn: fetchAuthUser,
    enabled: restoreSession,
    retry: false,
    staleTime: Infinity,
  });

  const loginMutation = useMutation({
    mutationFn: (payload: AuthPayload) => submitAuth("/api/auth/login", payload),
    onSuccess: (user) => {
      rememberAuthSession();
      queryClient.setQueryData(AUTH_USER_QUERY_KEY, user);
      setLocation("/dashboard");
    },
  });

  const signUpMutation = useMutation({
    mutationFn: (payload: AuthPayload) => submitAuth("/api/auth/signup", payload),
    onSuccess: (user) => {
      rememberAuthSession();
      queryClient.setQueryData(AUTH_USER_QUERY_KEY, user);
      setLocation("/dashboard");
    },
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSettled: () => {
      forgetAuthSession();
      queryClient.clear();
      queryClient.setQueryData(AUTH_USER_QUERY_KEY, null);
    },
  });

  return {
    user,
    isLoading: restoreSession ? isLoading : false,
    isAuthenticated: !!user,
    login: loginMutation.mutate,
    signUp: signUpMutation.mutate,
    authError: loginMutation.error ?? signUpMutation.error,
    isSubmittingAuth: loginMutation.isPending || signUpMutation.isPending,
    logout: logoutMutation.mutateAsync,
    isLoggingOut: logoutMutation.isPending,
  };
}
