import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function getErrorMessage(res: Response) {
  const text = await res.text();
  if (!text) return res.statusText;
  try {
    return JSON.parse(text).message ?? text;
  } catch {
    return text;
  }
}

export class ApiStatusError extends Error {
  constructor(public status: number, message: string) {
    super(`${status}: ${message}`);
    this.name = "ApiStatusError";
  }
}

export function isTerminalAuthStatus(status: number) {
  return status === 401 || status === 403 || status === 429;
}

export function shouldContinuePolling(error: unknown) {
  return !(error instanceof ApiStatusError && isTerminalAuthStatus(error.status));
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) throw new ApiStatusError(res.status, await getErrorMessage(res));
}

export type ApiEnvelope<T> = {
  statusCode?: number;
  data?: Record<string, unknown> | T;
  message?: string;
  success?: boolean;
};

export function unwrapApiResponse<T>(payload: unknown, preferredKeys: string[] = []): T {
  if (!payload || typeof payload !== "object" || !("data" in payload)) return payload as T;
  const data = (payload as ApiEnvelope<T>).data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return data as T;
  const record = data as Record<string, unknown>;
  for (const key of preferredKeys) if (key in record) return record[key] as T;
  const values = Object.values(record);
  return (values.length === 1 ? values[0] : data) as T;
}

export async function apiJson<T>(url: string, init?: RequestInit, preferredKeys: string[] = []): Promise<T> {
  const res = await fetch(url, { credentials: "include", ...init, headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers } });
  await throwIfResNotOk(res);
  if (res.status === 204) return undefined as T;
  return unwrapApiResponse<T>(await res.json(), preferredKeys);
}

export async function apiRequest(method: string, url: string, data?: unknown): Promise<Response> {
  const res = await fetch(url, {
    method,
    headers: data !== undefined ? { "Content-Type": "application/json" } : {},
    body: data !== undefined ? JSON.stringify(data) : undefined,
    credentials: "include",
  });
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export function getQueryFn<T = unknown>({ on401: unauthorizedBehavior }: { on401: UnauthorizedBehavior }): QueryFunction<T> {
  return async ({ queryKey }) => {
    const res = await fetch(queryKey.join("/") as string, { credentials: "include" });
    if (unauthorizedBehavior === "returnNull" && res.status === 401) return null as unknown as T;
    await throwIfResNotOk(res);
    return unwrapApiResponse<T>(await res.json());
  };
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { queryFn: getQueryFn({ on401: "throw" }), refetchInterval: false, refetchOnWindowFocus: false, staleTime: Infinity, retry: false },
    mutations: { retry: false },
  },
});
