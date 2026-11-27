import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/outlets")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () => pulseHead("Outlets", "Sales and stock across Salitex’s six outlets."),
  component: Page,
  errorComponent: () => <PulseApp screen="outlets" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="outlets" />;
}
