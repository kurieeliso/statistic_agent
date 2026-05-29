import { useEffect, useRef, useState } from "react";
import { taskLogsWsUrl } from "@/api/tasks";
import { useEndpointStore } from "@/store/endpoint";
import type { LogEntry } from "@/types/log";
import type { SocketStatus } from "@/types/stats";

interface Options {
  taskId: string | null;
  enabled?: boolean;
  /** Cap how many lines we keep in memory. */
  maxEntries?: number;
}

const RECONNECT_BASE_MS = 3000;
const RECONNECT_MAX_MS = 10_000;

interface State {
  entries: LogEntry[];
  status: SocketStatus;
  error: string | null;
}

/**
 * Connects to /ws/tasks/{id}/logs. The backend backfills the history then tails.
 * Entries are appended in chronological order; we de-duplicate by `id`.
 */
export function useTaskLogsSocket({
  taskId,
  enabled = true,
  maxEntries = 2000,
}: Options) {
  const [state, setState] = useState<State>({
    entries: [],
    status: "connecting",
    error: null,
  });
  const seenIds = useRef<Set<string>>(new Set());
  const endpointVersion = useEndpointStore((s) => s.version);

  useEffect(() => {
    seenIds.current = new Set();
    setState({ entries: [], status: "connecting", error: null });
  }, [taskId, endpointVersion]);

  useEffect(() => {
    if (!taskId || !enabled) {
      setState((s) => ({ ...s, status: "disconnected" }));
      return;
    }

    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;
    let cancelled = false;

    const scheduleReconnect = () => {
      if (cancelled) return;
      const delay = Math.min(
        RECONNECT_BASE_MS + attempt * 1000,
        RECONNECT_MAX_MS,
      );
      attempt += 1;
      setState((s) => ({ ...s, status: "reconnecting" }));
      reconnectTimer = setTimeout(connect, delay);
    };

    const connect = () => {
      if (cancelled) return;
      setState((s) => ({ ...s, status: "connecting" }));
      const url = taskLogsWsUrl(taskId);
      // eslint-disable-next-line no-console
      console.info(`[ws/tasks/${taskId}/logs] connecting →`, url);
      try {
        ws = new WebSocket(url);
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn(`[ws/tasks/${taskId}/logs] constructor threw`, err);
        scheduleReconnect();
        return;
      }

      ws.onopen = () => {
        attempt = 0;
        setState((s) => ({ ...s, status: "connected", error: null }));
        // eslint-disable-next-line no-console
        console.info(`[ws/tasks/${taskId}/logs] connected`);
      };
      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as
            | LogEntry
            | { error?: string };
          if (parsed && "error" in parsed && parsed.error) {
            cancelled = true;
            setState((s) => ({
              ...s,
              status: "disconnected",
              error: parsed.error ?? "Unknown error",
            }));
            ws?.close();
            return;
          }
          const entry = parsed as LogEntry;
          if (!entry?.id) return;
          if (seenIds.current.has(entry.id)) return;
          seenIds.current.add(entry.id);

          setState((s) => {
            const next = [...s.entries, entry];
            if (next.length > maxEntries) {
              const drop = next.length - maxEntries;
              for (let i = 0; i < drop; i++) {
                seenIds.current.delete(next[i].id);
              }
              return { ...s, entries: next.slice(drop) };
            }
            return { ...s, entries: next };
          });
        } catch {
          // ignore malformed line
        }
      };
      ws.onclose = (event) => {
        // eslint-disable-next-line no-console
        console.warn(
          `[ws/tasks/${taskId}/logs] closed code=${event.code} reason="${event.reason}" wasClean=${event.wasClean}`,
        );
        if (!cancelled) scheduleReconnect();
      };
      ws.onerror = (event) => {
        // eslint-disable-next-line no-console
        console.warn(`[ws/tasks/${taskId}/logs] error event`, event);
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) {
        ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
        try {
          ws.close();
        } catch {
          // ignore
        }
      }
    };
  }, [taskId, enabled, maxEntries, endpointVersion]);

  return state;
}
