import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/capital")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () => pulseHead("Capital blocked", "Money tied up in fabric, vendors and stock."),
  component: Page,
  errorComponent: () => <PulseApp screen="capital" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="capital" />;
}
