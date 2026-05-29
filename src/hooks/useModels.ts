import { useQuery } from "@tanstack/react-query";
import { getModels } from "@/api/models";

export function useModels() {
  return useQuery({
    queryKey: ["models"],
    queryFn: ({ signal }) => getModels(signal),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}
