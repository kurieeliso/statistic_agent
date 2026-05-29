import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getDiagnostics, rebuildIndexes, setBudget } from "@/api/admin";

export function useRebuildIndexes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: rebuildIndexes,
    onSuccess: () => {
      // Indexes changed — refresh anything that depends on them.
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["integrations"] });
      qc.invalidateQueries({ queryKey: ["diagnostics"] });
    },
  });
}

export function useSetBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      provider,
      value,
    }: {
      provider: string;
      value: number | null;
    }) => setBudget(provider, value),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["integrations"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

export function useDiagnostics(enabled: boolean) {
  return useQuery({
    queryKey: ["diagnostics"],
    queryFn: ({ signal }) => getDiagnostics(signal),
    enabled,
    staleTime: 5_000,
    refetchOnWindowFocus: false,
  });
}
