import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/warehouse")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () => pulseHead("Warehouse days", "How long finished stock sits in the warehouse."),
  component: Page,
  errorComponent: () => <PulseApp screen="warehouse" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="warehouse" />;
}
