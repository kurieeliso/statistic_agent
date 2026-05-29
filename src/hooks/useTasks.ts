import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getTask, getTasks } from "@/api/tasks";
import type { TaskQuery, TaskRecord, TasksResponse } from "@/types/task";
import { useTasksSocket } from "./useTasksSocket";
import { playEventSound, type SoundEvent } from "@/lib/sounds";

export function tasksQueryKey(query: TaskQuery) {
  return ["tasks", query] as const;
}

export function useTasks(query: TaskQuery) {
  return useQuery<TasksResponse>({
    queryKey: tasksQueryKey(query),
    queryFn: ({ signal }) => getTasks(query, signal),
    staleTime: 5_000,
    refetchOnWindowFocus: false,
  });
}

export function useTask(id: string | null) {
  return useQuery<TaskRecord>({
    queryKey: ["task", id],
    queryFn: ({ signal }) => getTask(id as string, signal),
    enabled: Boolean(id),
    refetchOnWindowFocus: false,
  });
}

/**
 * Subscribes to the global /ws/tasks feed and merges incoming task events
 * into every cached `["tasks", *]` query and the matching `["task", id]` query.
 */
/** Minimum gap (ms) between any two audio cues — prevents bursty events from
 *  spamming the user with overlapping sounds. */
const SOUND_COOLDOWN_MS = 1500;

/** Coalesce stats refetches when a flood of task events arrives at once. */
const STATS_REFRESH_DEBOUNCE_MS = 250;

export function useGlobalTasksLiveFeed() {
  const queryClient = useQueryClient();

  // Per-task memory of what we've already announced, so that a flood of
  // `task_updated` events that all carry status: "completed" only beeps once.
  const announcedRef = useRef<Map<string, TaskRecord["status"]>>(new Map());
  const lastSoundAtRef = useRef<number>(0);
  const statsRefreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  // Schedule a debounced invalidation of every stats-derived query.
  // The dashboard subscribes to /ws/stats for live numeric updates, but on
  // some backend builds that channel goes silent — task events from /ws/tasks
  // are a reliable secondary signal that aggregates have changed, so we use
  // them to trigger a stats refetch.
  const scheduleStatsRefresh = () => {
    if (statsRefreshTimerRef.current) return;
    statsRefreshTimerRef.current = setTimeout(() => {
      statsRefreshTimerRef.current = null;
      // Stats — both global and per-filter (project_id, user_id) variants.
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      // Project lists + individual project detail caches.
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["project"] });
      // Integrations (calls today / errors today change with traffic).
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
    }, STATS_REFRESH_DEBOUNCE_MS);
  };

  const { status } = useTasksSocket({
    onEvent: (evt) => {
      const incoming = evt.task;
      if (!incoming?.id) return;

      // --- Audio feedback ---------------------------------------------------
      // Beep on:
      //   • a brand-new task entering the system (task_created), once per id;
      //   • a terminal transition (completed / failed / cancelled).
      // The 1.5s global cooldown still applies, so even a burst of tasks
      // produces at most one chirp per cooldown window.
      const prev = announcedRef.current.get(incoming.id);
      const next = incoming.status;
      let soundEvt: SoundEvent | null = null;
      if (evt.type === "task_created" && prev === undefined) {
        soundEvt = "task_created";
      } else if (next && next !== prev) {
        if (next === "completed") soundEvt = "task_completed";
        else if (next === "failed") soundEvt = "task_failed";
        else if (next === "cancelled") soundEvt = "task_cancelled";
      }
      if (next) announcedRef.current.set(incoming.id, next);
      if (soundEvt) {
        const now = Date.now();
        if (now - lastSoundAtRef.current >= SOUND_COOLDOWN_MS) {
          lastSoundAtRef.current = now;
          playEventSound(soundEvt);
        }
      }
      // ---------------------------------------------------------------------

      queryClient.setQueriesData<TasksResponse>({ queryKey: ["tasks"] }, (data) => {
        if (!data) return data;
        const list = data.tasks ?? [];
        const idx = list.findIndex((t) => t.id === incoming.id);
        if (evt.type === "task_created") {
          if (idx >= 0) return data;
          return {
            ...data,
            total: (data.total ?? 0) + 1,
            tasks: [incoming, ...list],
          };
        }
        if (idx >= 0) {
          const next = list.slice();
          next[idx] = { ...next[idx], ...incoming };
          return { ...data, tasks: next };
        }
        // unknown task came in — prepend
        return {
          ...data,
          total: (data.total ?? 0) + 1,
          tasks: [incoming, ...list],
        };
      });

      queryClient.setQueryData<TaskRecord>(["task", incoming.id], (existing) => {
        if (!existing) return existing;
        return { ...existing, ...incoming };
      });

      // A task event is always a signal that aggregated stats may have moved.
      scheduleStatsRefresh();
    },
  });

  // Clear pending stats-refresh timer on unmount so it doesn't fire after the
  // user navigates away.
  useEffect(() => {
    return () => {
      if (statsRefreshTimerRef.current) {
        clearTimeout(statsRefreshTimerRef.current);
        statsRefreshTimerRef.current = null;
      }
    };
  }, []);

  // Force re-render when status changes externally — handled internally by useTasksSocket.
  useEffect(() => {}, [status]);

  return { status };
}
