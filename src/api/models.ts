import { API_URL, authHeaders } from "./stats";
import type { ModelEntry, ModelsResponse } from "@/types/models";

export async function getModels(signal?: AbortSignal): Promise<ModelEntry[]> {
  const res = await fetch(`${API_URL}/api/models`, {
    headers: authHeaders(),
    signal,
  });
  if (!res.ok) {
    throw new Error(`Failed to load models: ${res.status}`);
  }
  const data = (await res.json()) as ModelsResponse | ModelEntry[];
  if (Array.isArray(data)) return data;
  return data?.models ?? [];
}
