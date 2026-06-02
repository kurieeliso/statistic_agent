import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getStats } from "@/api/stats";
import { statsQueryKey } from "./useStats";
import { useManualBalance } from "@/store/manualBalance";
import type { StatsResponse } from "@/types/stats";

/**
 * Reads the `financial` block from whichever stats query already exists
 * in the cache (most recent). Falls back to its own fetch when nothing is
 * available yet. Tolerant of alternate field names.
 *
 * If the user has set a manual balance override (in `useManualBalance`),
 * it takes precedence over the backend value — that's the escape hatch for
 * the cases where the backend can't pull live credit at all.
 */
export function useBalance() {
  const qc = useQueryClient();
  const manualBalance = useManualBalance((s) => s.value);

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

  const backendBalance = pickNumOrNull(
    financial?.balance,
    financial?.current_balance,
    financial?.remaining,
  );
  const spent = pickNum(financial?.spent);
  const budget = pickNum(financial?.budget);

  // Manual override wins when set.
  const balance = manualBalance != null ? manualBalance : backendBalance;
  const balanceKnown = balance != null;
  const isManual = manualBalance != null;

  return {
    balance: balance ?? 0,
    balanceKnown,
    spent,
    budget,
    isManual,
    isLoading: !data && manualBalance == null,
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
