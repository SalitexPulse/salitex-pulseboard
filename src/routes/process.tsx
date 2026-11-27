import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/process")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () => pulseHead("Process speed", "Salitex production stages and time to dispatch."),
  component: Page,
  errorComponent: () => <PulseApp screen="process" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="process" />;
}
