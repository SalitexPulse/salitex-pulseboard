import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/bestsellers")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () =>
    pulseHead("Best-seller watch", "Watch Salitex best-selling designs and days of stock cover."),
  component: Page,
  errorComponent: () => <PulseApp screen="bestsellers" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="bestsellers" />;
}
