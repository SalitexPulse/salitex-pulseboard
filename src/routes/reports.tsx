import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/reports")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () => pulseHead("Daily reports", "Download Salitex daily sample business reports."),
  component: Page,
  errorComponent: () => <PulseApp screen="reports" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="reports" />;
}
