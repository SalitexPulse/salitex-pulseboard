import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { pulseQuery, type PulseSearch } from "@/data/queries";
export const usePulse = () => useSuspenseQuery(pulseQuery);
export type Pulse = ReturnType<typeof usePulse>["data"];
export function useLayers() {
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const queryClient = useQueryClient();
  const prefetch = () => void queryClient.prefetchQuery(pulseQuery);
  const update = (next: PulseSearch) => void navigate({ to: ".", search: next });
  const open = (panel: string, row?: string) => {
    prefetch();
    update(row ? { panel, row } : { panel });
  };
  return { search, open, update, close: () => update({}), prefetch };
}
