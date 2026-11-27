import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/complaints")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () =>
    pulseHead("Customer care", "Review Salitex customer complaints by reason and design."),
  component: Page,
  errorComponent: () => <PulseApp screen="complaints" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="complaints" />;
}
