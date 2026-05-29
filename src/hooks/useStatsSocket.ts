import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { wsUrl } from "@/api/stats";
import { statsQueryKey } from "./useStats";
import { useConnection } from "@/store/connection";
import { useEndpointStore } from "@/store/endpoint";
import type { StatsFilters, StatsResponse } from "@/types/stats";

interface Options {
  enabled?: boolean;
  filters: StatsFilters;
}

const RECONNECT_BASE_MS = 3000;
const RECONNECT_MAX_MS = 10_000;

export function useStatsSocket({ enabled = true, filters }: Options) {
  const queryClient = useQueryClient();
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const status = useConnection((s) => s.status);
  const lastMessageAt = useConnection((s) => s.lastMessageAt);
  const setStatus = useConnection((s) => s.setStatus);
  const setLastMessageAt = useConnection((s) => s.setLastMessageAt);
  // Reopen the socket whenever the user switches backend.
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
      const url = wsUrl("/ws/stats");
      // eslint-disable-next-line no-console
      console.info("[ws/stats] connecting →", url);
      try {
        ws = new WebSocket(url);
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn("[ws/stats] constructor threw", err);
        scheduleReconnect();
        return;
      }

      ws.onopen = () => {
        attempt = 0;
        setStatus("connected");
        // eslint-disable-next-line no-console
        console.info("[ws/stats] connected");
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as StatsResponse;
          if (parsed && typeof parsed === "object") {
            queryClient.setQueryData<StatsResponse>(
              statsQueryKey(filtersRef.current),
              parsed,
            );
            setLastMessageAt(Date.now());
          }
        } catch {
          // ignore malformed payloads
        }
      };

      ws.onerror = (event) => {
        // eslint-disable-next-line no-console
        console.warn("[ws/stats] error event", event);
      };

      ws.onclose = (event) => {
        // eslint-disable-next-line no-console
        console.warn(
          `[ws/stats] closed code=${event.code} reason="${event.reason}" wasClean=${event.wasClean}`,
        );
        if (cancelled) return;
        scheduleReconnect();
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
  }, [enabled, queryClient, setStatus, setLastMessageAt, endpointVersion]);

  return { status, lastMessageAt };
}
