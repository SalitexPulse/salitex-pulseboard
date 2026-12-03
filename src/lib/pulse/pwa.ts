export async function registerPulsePwa() {
  if (!("serviceWorker" in navigator)) return;
  const host = window.location.hostname.toLowerCase();
  const isLovableHost =
    host.endsWith(".lovable.app") ||
    host.endsWith(".gpt-eng.com") ||
    host.endsWith(".gptengineer.run");
  const previewLabel = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(host.split(".")[0] ?? "");
  const projectDev = /^project--.+-dev\./.test(host);
  const internal = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"].some(
    (domain) => host === domain || host.endsWith(`.${domain}`),
  );
  const refused =
    !import.meta.env.PROD ||
    window.self !== window.top ||
    (isLovableHost && (previewLabel || projectDev)) ||
    internal ||
    new URLSearchParams(location.search).get("sw") === "off";
  if (refused) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations
        .filter(
          (reg) =>
            reg.active?.scriptURL.endsWith("/sw.js") || reg.waiting?.scriptURL.endsWith("/sw.js"),
        )
        .map((reg) => reg.unregister()),
    );
    return;
  }
  await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  console.info("Offline mode is ready");
  const warm = async () => {
    await Promise.allSettled(
      [
        "/",
        "/ads",
        "/bestsellers",
        "/stock",
        "/fulfilment",
        "/complaints",
        "/reports",
        "/settings",
        "/fabric",
        "/finished",
        "/process",
        "/outlets",
      ].map((path) => fetch(path, { headers: { Accept: "text/html" } })),
    );
  };
  if (navigator.serviceWorker.controller) void warm();
  else
    navigator.serviceWorker.addEventListener("controllerchange", () => void warm(), { once: true });
}
