import { useQuery } from "@tanstack/react-query";
import { getStats } from "@/api/stats";
import type { StatsFilters, StatsResponse } from "@/types/stats";

export function statsQueryKey(filters: StatsFilters) {
  return ["stats", filters] as const;
}

/**
 * Stats query with a dual-rate polling fallback:
 *
 *  • `pollingEnabled = true`  → WS is dead → poll every 15s.
 *  • `pollingEnabled = false` → WS is "connected" → poll every 45s anyway,
 *    so that a silently-open `/ws/stats` socket (which some backend builds
 *    accept but never send anything to) doesn't freeze the dashboard.
 *
 * On top of this, `useGlobalTasksLiveFeed` invalidates `["stats"]` on each
 * task event, so anything the user actually does triggers an immediate
 * refresh — polling is only a safety net for idle gaps.
 */
export function useStats(filters: StatsFilters, pollingEnabled: boolean) {
  return useQuery<StatsResponse>({
    queryKey: statsQueryKey(filters),
    queryFn: ({ signal }) => getStats(filters, signal),
    refetchInterval: pollingEnabled ? 15_000 : 45_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: 10_000,
  });
}
