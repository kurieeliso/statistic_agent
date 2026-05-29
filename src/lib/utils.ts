import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: number | undefined | null): string {
  if (value == null || Number.isNaN(value)) return "0";
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return Math.round(value).toLocaleString("en-US");
}

export function formatMoney(value: number | undefined | null): string {
  if (value == null || Number.isNaN(value)) return "$0.00";
  return `$${value.toFixed(2)}`;
}

export function formatPercent(value: number | undefined | null): string {
  if (value == null || Number.isNaN(value)) return "0.0%";
  // Accept either 0..1 or 0..100 inputs.
  const v = value <= 1 ? value * 100 : value;
  return `${v.toFixed(1)}%`;
}

export function isNumberMap(value: unknown): value is Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.values(value as Record<string, unknown>).every(
    (v) => typeof v === "number" && Number.isFinite(v),
  );
}

/**
 * Build a daily-bucketed timeline from a list of tasks. Used as a graceful
 * fallback when the backend doesn't ship `stats.timeline` for narrow filters
 * (e.g. on the per-project page).
 */
export function buildTimelineFromTasks(
  tasks: Array<{
    status?: string;
    created_at?: string;
    updated_at?: string;
    completed_at?: string | null;
  }>,
): Array<{
  timestamp: string;
  tasks: number;
  completed: number;
  failed: number;
}> {
  const buckets = new Map<
    string,
    { tasks: number; completed: number; failed: number }
  >();
  for (const t of tasks) {
    const raw =
      t.created_at ||
      t.updated_at ||
      t.completed_at ||
      "";
    if (!raw) continue;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) continue;
    const key = d.toISOString().slice(0, 10); // YYYY-MM-DD
    const b =
      buckets.get(key) ?? { tasks: 0, completed: 0, failed: 0 };
    b.tasks += 1;
    if (t.status === "completed") b.completed += 1;
    if (t.status === "failed") b.failed += 1;
    buckets.set(key, b);
  }
  return Array.from(buckets.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([timestamp, v]) => ({ timestamp, ...v }));
}

export function toNumberEntries(value: unknown): Array<{ name: string; value: number }> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const entries: Array<{ name: string; value: number }> = [];
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === "number" && Number.isFinite(v)) {
      entries.push({ name: k, value: v });
    } else if (v && typeof v === "object") {
      // Some backends nest { count: n, cost: n } under each key — try common fields.
      const obj = v as Record<string, unknown>;
      const candidate =
        (typeof obj.value === "number" && obj.value) ||
        (typeof obj.count === "number" && obj.count) ||
        (typeof obj.total === "number" && obj.total) ||
        (typeof obj.tokens === "number" && obj.tokens) ||
        (typeof obj.cost === "number" && obj.cost) ||
        (typeof obj.spent === "number" && obj.spent);
      if (typeof candidate === "number") entries.push({ name: k, value: candidate });
    }
  }
  return entries;
}
