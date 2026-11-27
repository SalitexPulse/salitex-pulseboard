import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/fulfilment")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () =>
    pulseHead("Orders & delivery", "Track Salitex fulfilment, delivery delays and returns."),
  component: Page,
  errorComponent: () => <PulseApp screen="fulfilment" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="fulfilment" />;
}
