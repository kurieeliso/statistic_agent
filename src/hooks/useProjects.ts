import { useQuery } from "@tanstack/react-query";
import { getProject, getProjects } from "@/api/projects";

/**
 * Projects list. Auto-refreshes:
 *   • every 15s in the foreground, just in case the WS-driven invalidation
 *     misses something (e.g. a backend that bumps aggregates without firing
 *     a task event we can hear);
 *   • immediately on focus, so switching back to the tab shows fresh counts.
 *
 * `useGlobalTasksLiveFeed` also invalidates `["projects"]` on every task
 * lifecycle event, so user activity triggers a near-instant refetch.
 */
export function useProjects() {
  return useQuery({
    queryKey: ["projects"],
    queryFn: ({ signal }) => getProjects(signal),
    staleTime: 5_000,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });
}

export function useProject(id: string | null) {
  return useQuery({
    queryKey: ["project", id],
    queryFn: ({ signal }) => getProject(id as string, signal),
    enabled: Boolean(id),
    staleTime: 5_000,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });
}
