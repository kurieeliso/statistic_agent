import { API_URL, authHeaders } from "./stats";

export interface DiagnosticsResponse {
  task_records?: {
    by_project_index_sizes?: Record<string, number>;
    needs_index_rebuild?: boolean;
    [key: string]: unknown;
  };
  hints?: string[];
  [key: string]: unknown;
}

export async function rebuildIndexes(): Promise<void> {
  const res = await fetch(`${API_URL}/api/admin/rebuild`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (!res.ok) {
    throw new Error(`Failed to rebuild indexes: ${res.status}`);
  }
}

export async function getDiagnostics(
  signal?: AbortSignal,
): Promise<DiagnosticsResponse> {
  const res = await fetch(`${API_URL}/api/admin/diagnostics`, {
    headers: authHeaders(),
    signal,
  });
  if (!res.ok) {
    throw new Error(`Failed to load diagnostics: ${res.status}`);
  }
  return (await res.json()) as DiagnosticsResponse;
}

export async function setBudget(
  provider: string,
  value: number | null,
): Promise<void> {
  const res = await fetch(`${API_URL}/api/admin/set_budget`, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ provider, value }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Failed to set budget: ${res.status} ${text}`);
  }
}
