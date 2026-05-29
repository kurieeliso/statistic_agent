import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getStats } from "@/api/stats";
import { statsQueryKey } from "./useStats";
import type { StatsResponse } from "@/types/stats";

/**
 * Reads the `financial` block from whichever stats query already exists
 * in the cache (most recent). Falls back to its own fetch when nothing is
 * available yet. Tolerant of alternate field names.
 */
export function useBalance() {
  const qc = useQueryClient();

  // Read directly from cache so this hook stays passive when the dashboard
  // is already driving the main stats query.
  const fromCache = qc.getQueryData<StatsResponse>(statsQueryKey({}));

  const query = useQuery({
    queryKey: ["stats", {}],
    queryFn: ({ signal }) => getStats({}, signal),
    refetchInterval: 30_000,
    refetchOnWindowFocus: false,
    enabled: !fromCache,
  });

  const data = fromCache ?? query.data;
  const financial = data?.financial as
    | (StatsResponse["financial"] & {
        current_balance?: number;
        remaining?: number;
      })
    | undefined;

  const balance = pickNumOrNull(
    financial?.balance,
    financial?.current_balance,
    financial?.remaining,
  );
  const spent = pickNum(financial?.spent);
  const budget = pickNum(financial?.budget);

  return {
    balance: balance ?? 0,
    balanceKnown: balance != null,
    spent,
    budget,
    isLoading: !data,
  };
}

function pickNumOrNull(...values: unknown[]): number | null {
  for (const v of values) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return null;
}

function pickNum(...values: unknown[]): number {
  for (const v of values) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return 0;
}
