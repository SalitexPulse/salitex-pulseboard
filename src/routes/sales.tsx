import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/sales")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () =>
    pulseHead("Sales", "Salitex daily sales, channels and what sold, from the daily report."),
  component: Page,
  errorComponent: () => <PulseApp screen="sales" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="sales" />;
}
