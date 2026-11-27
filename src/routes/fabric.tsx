import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/fabric")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () => pulseHead("Fabric age", "Salitex fabric lots and time spent in the warehouse."),
  component: Page,
  errorComponent: () => <PulseApp screen="fabric" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="fabric" />;
}
