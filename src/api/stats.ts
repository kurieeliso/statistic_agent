import { getAuthToken } from "@/store/auth";
import { getApiUrl, getWsUrl } from "@/lib/endpoint";
import { useEndpointStore } from "@/store/endpoint";
import type { StatsFilters, StatsResponse } from "@/types/stats";

/**
 * Module-cached API/WS base. Updated once per endpoint switch (via the
 * zustand subscription below) — avoids reading & parsing localStorage on
 * every template-literal expansion.
 */
let _apiBase = getApiUrl();
let _wsBase = getWsUrl();

useEndpointStore.subscribe(() => {
  _apiBase = getApiUrl();
  _wsBase = getWsUrl();
});

export function apiUrl(): string {
  return _apiBase;
}

/**
 * `API_URL` is an object whose `toString()` returns the current API base.
 * Lets `${API_URL}/api/stats` work without touching the dozens of existing
 * call sites when the user switches backends at runtime.
 */
export const API_URL: string = {
  toString() {
    return _apiBase;
  },
} as unknown as string;

/** Compose a WS URL with the configured base, requested path and current
 *  auth token. */
export function buildWsUrl(path: string): string {
  try {
    const u = new URL(_wsBase);
    if (path) u.pathname = path;
    const token = getAuthToken();
    if (token) u.searchParams.set("token", token);
    return u.toString();
  } catch {
    return _wsBase;
  }
}

export const WS_URL: string = {
  toString() {
    return buildWsUrl("/ws/stats");
  },
} as unknown as string;

/** Explicit, predictable string getter — use this where you need to pass
 *  the URL to APIs that don't coerce via toString (e.g. `new URL(…)`). */
export function wsUrl(path = "/ws/stats"): string {
  return buildWsUrl(path);
}

export function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function buildQuery(filters?: StatsFilters): string {
  if (!filters) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value && typeof value === "string" && value.trim().length > 0) {
      params.set(key, value);
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export async function getStats(
  filters?: StatsFilters,
  signal?: AbortSignal,
): Promise<StatsResponse> {
  const res = await fetch(`${API_URL}/api/stats${buildQuery(filters)}`, {
    method: "GET",
    headers: authHeaders(),
    signal,
  });
  if (!res.ok) {
    throw new Error(`Failed to load stats: ${res.status} ${res.statusText}`);
  }
  const data = (await res.json()) as StatsResponse;
  return data ?? {};
}
