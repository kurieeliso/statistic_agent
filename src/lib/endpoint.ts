/**
 * Backend endpoint resolution.
 *
 * The frontend now talks to a single fixed backend — there used to be a
 * preset switcher (Cloudflare tunnel / AWS / Local) but that's been
 * retired. The URL comes from .env at build time, with a hard-coded fallback
 * for safety.
 */

import { useEndpointStore } from "@/store/endpoint";

const ENV_API = (import.meta.env.VITE_API_URL as string | undefined) ?? "";
const ENV_WS = (import.meta.env.VITE_WS_URL as string | undefined) ?? "";

const FALLBACK_API = "http://116.203.53.111:8082";
const FALLBACK_WS = "ws://116.203.53.111:8082/ws/stats";

// Wipe any preset/override left over from the old multi-server build. Lives
// at module load — runs once on every page load.
if (typeof window !== "undefined") {
  try {
    window.localStorage.removeItem("endpoint:override");
  } catch {
    // ignore — private mode etc.
  }
}

/** API base URL (no trailing slash). */
export function getApiUrl(): string {
  return (ENV_API || FALLBACK_API).replace(/\/+$/, "");
}

/** WS base URL. */
export function getWsUrl(): string {
  return ENV_WS || FALLBACK_WS;
}

/** Stub kept so `setEndpoint` callers don't crash if some legacy code paths
 *  still reach for it. The new build has no switcher UI. */
export function setEndpoint(_api: string, _ws: string, _presetId?: string): void {
  useEndpointStore.getState().bump();
}

export function clearEndpoint(): void {
  useEndpointStore.getState().bump();
}
