import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/finished")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () => pulseHead("Finished-goods age", "Review the age of Salitex finished stock."),
  component: Page,
  errorComponent: () => <PulseApp screen="finished" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="finished" />;
}
