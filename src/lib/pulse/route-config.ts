import { pulseQuery, validatePulseSearch } from "@/data/queries";
import type { QueryClient } from "@tanstack/react-query";
export const routeSearch = validatePulseSearch;
export const loadPulse = ({ context }: { context: { queryClient: QueryClient } }) =>
  context.queryClient.ensureQueryData(pulseQuery);
export function pulseHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · Salitex Pulse` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · Salitex Pulse` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  };
}
