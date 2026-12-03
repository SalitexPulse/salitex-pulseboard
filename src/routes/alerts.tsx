import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/alerts")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () => pulseHead("Needs attention", "Everything that needs a decision today."),
  component: Page,
  errorComponent: () => <PulseApp screen="alerts" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="alerts" />;
}
