import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getIntegrations, refreshIntegrations } from "@/api/integrations";

export function useIntegrations() {
  return useQuery({
    queryKey: ["integrations"],
    queryFn: ({ signal }) => getIntegrations(signal),
    staleTime: 15_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useRefreshIntegrations() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: refreshIntegrations,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["integrations"] }),
  });
}
