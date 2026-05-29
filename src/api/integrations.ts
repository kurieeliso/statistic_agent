import { API_URL, authHeaders } from "./stats";
import type { IntegrationsResponse } from "@/types/integrations";

export async function getIntegrations(
  signal?: AbortSignal,
): Promise<IntegrationsResponse> {
  const res = await fetch(`${API_URL}/api/integrations`, {
    headers: authHeaders(),
    signal,
  });
  if (!res.ok) {
    throw new Error(`Failed to load integrations: ${res.status}`);
  }
  const data = (await res.json()) as IntegrationsResponse;
  return {
    providers: data?.providers ?? [],
    trackers: data?.trackers ?? [],
  };
}

export async function refreshIntegrations(): Promise<void> {
  const res = await fetch(`${API_URL}/api/integrations/refresh`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(`Failed to refresh integrations: ${res.status}`);
}
