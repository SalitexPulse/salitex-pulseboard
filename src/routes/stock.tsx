import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/stock")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () => pulseHead("Stock", "Salitex warehouse inventory and website availability."),
  component: Page,
  errorComponent: () => <PulseApp screen="stock" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="stock" />;
}
