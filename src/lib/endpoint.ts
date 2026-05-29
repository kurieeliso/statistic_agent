/**
 * Runtime API/WS endpoint resolution.
 *
 * The user can pick between presets (Tunnel, AWS, Local) or paste a custom
 * URL. Selection is persisted in localStorage. Switching no longer reloads
 * the page — `useEndpointStore.bump()` causes WS-owning hooks to reconnect
 * and the App-level effect invalidates all React Query data, so only the
 * content area refreshes while the layout stays put.
 */

import { useEndpointStore } from "@/store/endpoint";

const ENV_API = (import.meta.env.VITE_API_URL as string | undefined) ?? "";
const ENV_WS = (import.meta.env.VITE_WS_URL as string | undefined) ?? "";

export interface EndpointPreset {
  id: string;
  label: string;
  api: string;
  ws: string;
}

export const ENDPOINT_PRESETS: EndpointPreset[] = [
  {
    id: "tunnel",
    label: "Tunnel · Cloudflare",
    api: "https://furnished-sagem-sullivan-virgin.trycloudflare.com",
    ws: "wss://furnished-sagem-sullivan-virgin.trycloudflare.com/ws/stats",
  },
  {
    id: "prod",
    label: "Production · AWS",
    api: "http://maintenance-agent-lb-1993859579.eu-north-1.elb.amazonaws.com",
    ws: "ws://maintenance-agent-lb-1993859579.eu-north-1.elb.amazonaws.com/ws/stats",
  },
  {
    id: "local",
    label: "Local · 127.0.0.1:8000",
    api: "http://127.0.0.1:8000",
    ws: "ws://127.0.0.1:8000/ws/stats",
  },
];

const STORAGE_KEY = "endpoint:override";

interface StoredEndpoint {
  presetId?: string;
  api: string;
  ws: string;
}

function readStored(): StoredEndpoint | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredEndpoint;
    if (typeof parsed?.api !== "string" || typeof parsed?.ws !== "string") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/** Resolve API base URL (no trailing slash). Re-evaluated every call. */
export function getApiUrl(): string {
  const stored = readStored();
  const raw = stored?.api || ENV_API || ENDPOINT_PRESETS[0].api;
  return raw.replace(/\/+$/, "");
}

/** Resolve WS base URL. Re-evaluated every call. */
export function getWsUrl(): string {
  const stored = readStored();
  return stored?.ws || ENV_WS || ENDPOINT_PRESETS[0].ws;
}

/** Which preset (if any) is currently active. */
export function getActiveEndpoint(): {
  presetId: string | null;
  api: string;
  ws: string;
  custom: boolean;
} {
  const api = getApiUrl();
  const ws = getWsUrl();
  const match = ENDPOINT_PRESETS.find(
    (p) => p.api.replace(/\/+$/, "") === api && p.ws === ws,
  );
  if (match) {
    return { presetId: match.id, api, ws, custom: false };
  }
  return { presetId: null, api, ws, custom: true };
}

/** Persist new endpoint and bump the version. Does NOT reload the page. */
export function setEndpoint(api: string, ws: string, presetId?: string): void {
  if (typeof window === "undefined") return;
  const next: StoredEndpoint = {
    presetId,
    api: api.replace(/\/+$/, ""),
    ws,
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  // Tells WS hooks + the App-level query invalidator that the backend changed.
  useEndpointStore.getState().bump();
}

/** Clear override (revert to env / first preset). Does NOT reload. */
export function clearEndpoint(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
  useEndpointStore.getState().bump();
}

/** Derive a sensible WS URL from an HTTP(S) API URL. */
export function deriveWsFromApi(apiUrl: string): string {
  try {
    const u = new URL(apiUrl);
    const proto = u.protocol === "https:" ? "wss:" : "ws:";
    return `${proto}//${u.host}/ws/stats`;
  } catch {
    return "";
  }
}
