import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/settings")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () =>
    pulseHead("Settings & security", "Manage Salitex Pulse sign-in devices and PIN security."),
  component: Page,
  errorComponent: () => <PulseApp screen="settings" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="settings" />;
}
