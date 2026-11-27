import { createFileRoute } from "@tanstack/react-router";
import { PulseApp } from "@/components/pulse/app";
import { loadPulse, pulseHead, routeSearch } from "@/lib/pulse/route-config";
export const Route = createFileRoute("/ads")({
  validateSearch: routeSearch,
  loader: loadPulse,
  head: () =>
    pulseHead(
      "Ads & marketing",
      "Salitex marketing spend, campaign performance and return on ad spend.",
    ),
  component: Page,
  errorComponent: () => <PulseApp screen="ads" />,
  notFoundComponent: () => <PulseApp screen="today" />,
});
function Page() {
  return <PulseApp screen="ads" />;
}
