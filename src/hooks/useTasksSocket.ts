import { useEffect, useRef, useState } from "react";
import { tasksWsUrl } from "@/api/tasks";
import { useEndpointStore } from "@/store/endpoint";
import type { TaskRecord, TaskWsEvent } from "@/types/task";
import type { SocketStatus } from "@/types/stats";

interface Options {
  enabled?: boolean;
  onEvent?: (event: TaskWsEvent) => void;
}

const RECONNECT_BASE_MS = 3000;
const RECONNECT_MAX_MS = 10_000;

/**
 * Subscribes to /ws/tasks. Calls onEvent for each parsed message.
 * Returns status for badge display.
 */
export function useTasksSocket({ enabled = true, onEvent }: Options) {
  const [status, setStatus] = useState<SocketStatus>("connecting");
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;
  const endpointVersion = useEndpointStore((s) => s.version);

  useEffect(() => {
    if (!enabled) {
      setStatus("disconnected");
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
      setStatus("reconnecting");
      reconnectTimer = setTimeout(connect, delay);
    };

    const connect = () => {
      if (cancelled) return;
      setStatus("connecting");
      const url = tasksWsUrl();
      // eslint-disable-next-line no-console
      console.info("[ws/tasks] connecting →", url);
      try {
        ws = new WebSocket(url);
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn("[ws/tasks] constructor threw", err);
        scheduleReconnect();
        return;
      }
      ws.onopen = () => {
        attempt = 0;
        setStatus("connected");
        // eslint-disable-next-line no-console
        console.info("[ws/tasks] connected");
      };
      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as Partial<TaskWsEvent> & {
            task?: TaskRecord;
            type?: string;
          };
          if (parsed?.type && parsed.task) {
            onEventRef.current?.(parsed as TaskWsEvent);
          }
        } catch {
          // ignore
        }
      };
      ws.onclose = (event) => {
        // eslint-disable-next-line no-console
        console.warn(
          `[ws/tasks] closed code=${event.code} reason="${event.reason}" wasClean=${event.wasClean}`,
        );
        if (!cancelled) scheduleReconnect();
      };
      ws.onerror = (event) => {
        // eslint-disable-next-line no-console
        console.warn("[ws/tasks] error event", event);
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
  }, [enabled, endpointVersion]);

  return { status };
}
