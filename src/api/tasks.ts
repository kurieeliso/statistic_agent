import { API_URL, authHeaders, buildWsUrl } from "./stats";
import type {
  ManualTaskResponse,
  TaskQuery,
  TaskRecord,
  TasksResponse,
} from "@/types/task";
import type { LogEntry, TaskLogsResponse } from "@/types/log";

function buildQuery(q?: TaskQuery): string {
  if (!q) return "";
  const p = new URLSearchParams();
  if (q.status && q.status !== "all") p.set("status", q.status);
  if (q.project_id) p.set("project_id", q.project_id);
  if (q.user_id) p.set("user_id", q.user_id);
  if (q.provider) p.set("provider", q.provider);
  if (q.model) p.set("model", q.model);
  if (typeof q.limit === "number") p.set("limit", String(q.limit));
  if (typeof q.offset === "number") p.set("offset", String(q.offset));
  const qs = p.toString();
  return qs ? `?${qs}` : "";
}

export async function getTasks(
  query?: TaskQuery,
  signal?: AbortSignal,
): Promise<TasksResponse> {
  const res = await fetch(`${API_URL}/api/tasks${buildQuery(query)}`, {
    method: "GET",
    headers: authHeaders(),
    signal,
  });
  if (!res.ok) {
    throw new Error(`Failed to load tasks: ${res.status} ${res.statusText}`);
  }
  const data = (await res.json()) as TasksResponse | TaskRecord[];
  if (Array.isArray(data)) return { tasks: data, total: data.length };
  return data;
}

export async function getTask(
  id: string,
  signal?: AbortSignal,
): Promise<TaskRecord> {
  const res = await fetch(`${API_URL}/api/tasks/${encodeURIComponent(id)}`, {
    headers: authHeaders(),
    signal,
  });
  if (!res.ok) {
    throw new Error(`Failed to load task: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as TaskRecord;
}

export async function getTaskLogs(
  id: string,
  opts?: { cursor?: string; limit?: number },
  signal?: AbortSignal,
): Promise<TaskLogsResponse> {
  const p = new URLSearchParams();
  if (opts?.cursor) p.set("cursor", opts.cursor);
  if (opts?.limit) p.set("limit", String(opts.limit));
  const qs = p.toString();
  const res = await fetch(
    `${API_URL}/api/tasks/${encodeURIComponent(id)}/logs${qs ? `?${qs}` : ""}`,
    { headers: authHeaders(), signal },
  );
  if (!res.ok) {
    throw new Error(`Failed to load task logs: ${res.status} ${res.statusText}`);
  }
  const data = (await res.json()) as TaskLogsResponse | LogEntry[];
  if (Array.isArray(data)) return { entries: data, next_cursor: null };
  return data;
}

export async function cancelTask(id: string): Promise<TaskRecord> {
  const res = await fetch(
    `${API_URL}/api/tasks/${encodeURIComponent(id)}/cancel`,
    { method: "POST", headers: authHeaders() },
  );
  if (!res.ok) {
    throw new Error(`Failed to cancel task: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as TaskRecord;
}

export async function retryTask(id: string): Promise<ManualTaskResponse> {
  const res = await fetch(
    `${API_URL}/api/tasks/${encodeURIComponent(id)}/retry`,
    { method: "POST", headers: authHeaders() },
  );
  if (!res.ok) {
    throw new Error(`Failed to retry task: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as ManualTaskResponse;
}

export const tasksWsUrl = () => buildWsUrl("/ws/tasks");
export const taskLogsWsUrl = (id: string) =>
  buildWsUrl(`/ws/tasks/${encodeURIComponent(id)}/logs`);
