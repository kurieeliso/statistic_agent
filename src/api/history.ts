import { API_URL, authHeaders } from "./stats";
import type { HistoryQuery, HistoryResponse } from "@/types/history";

function buildQuery(q?: HistoryQuery): string {
  if (!q) return "";
  const p = new URLSearchParams();
  if (q.cursor) p.set("cursor", q.cursor);
  if (q.limit) p.set("limit", String(q.limit));
  if (q.from) p.set("from", q.from);
  if (q.to) p.set("to", q.to);
  if (q.type) p.set("type", q.type);
  if (q.project_id) p.set("project_id", q.project_id);
  if (q.user_id) p.set("user_id", q.user_id);
  const qs = p.toString();
  return qs ? `?${qs}` : "";
}

export async function getHistory(
  query?: HistoryQuery,
  signal?: AbortSignal,
): Promise<HistoryResponse> {
  const res = await fetch(`${API_URL}/api/history${buildQuery(query)}`, {
    headers: authHeaders(),
    signal,
  });
  if (!res.ok) throw new Error(`Failed to load history: ${res.status}`);
  return (await res.json()) as HistoryResponse;
}
