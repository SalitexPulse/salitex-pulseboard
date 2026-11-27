import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () => pulseHead("Today", "A private daily view of Salitex sales, orders and stock."),
  component: Page,
  errorComponent: () => <PulseApp screen="today" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="today" />;
}
