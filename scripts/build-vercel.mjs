// Build for Vercel (Round 2 · T14):  npm run build:vercel
// 1. builds with Nitro's "vercel" preset (set here, so the repo's own default, used by Lovable, never changes)
// 2. copies the offline worker (sw.js + workbox-*.js) into the folder Vercel serves
// 3. gives sw.js the headers a service worker needs (never cached, allowed on the whole site)
// 4. refuses to finish if any file the worker precaches is missing (that would silently break offline)
// Env: STL_API_URL (optional) forwards /api/* to the STL server; see docs/DEPLOY_VERCEL.md.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SECURITY_HEADERS } from "./security-headers.mjs";

const STATIC = ".vercel/output/static";
const run = (cmd, args, env = {}) => {
  const r = spawnSync(cmd, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...env },
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

run("npx", ["vite", "build"], { NITRO_PRESET: "vercel" });

if (!existsSync(STATIC)) {
  console.error(`Expected ${STATIC} after the build, but it is not there.`);
  process.exit(1);
}
const files = existsSync("dist")
  ? readdirSync("dist").filter((f) => f === "sw.js" || /^workbox-[\w-]+\.js$/.test(f))
  : [];
if (!files.includes("sw.js")) {
  console.error(
    "The build produced no sw.js, so offline mode would not work. Check the VitePWA settings in vite.config.ts.",
  );
  process.exit(1);
}
for (const f of files) copyFileSync(join("dist", f), join(STATIC, f));
console.log(`Copied ${files.join(", ")} into ${STATIC}`);

const cfgPath = ".vercel/output/config.json";
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
const stlApi = (process.env.STL_API_URL || "").replace(/\/+$/, "");
// the portal and the STL server share one address: /api/* is forwarded there before anything else is looked up
const apiRoute = stlApi ? [{ src: "/api/(.*)", dest: `${stlApi}/api/$1` }] : [];
const filesystem = cfg.routes.findIndex((r) => r.handle === "filesystem");
const routes = [...cfg.routes];
routes.splice(filesystem < 0 ? routes.length : filesystem, 0, ...apiRoute);
cfg.routes = [
  // every response carries the security headers (content policy, framing, referrer, HSTS ...)
  { src: "/(.*)", headers: SECURITY_HEADERS, continue: true },
  {
    src: "/sw.js",
    headers: {
      "cache-control": "public, max-age=0, must-revalidate",
      "service-worker-allowed": "/",
    },
    continue: true,
  },
  ...routes,
];
writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));

run("node", ["scripts/check-sw.mjs", "dist/sw.js", STATIC]);
console.log("Vercel build ready in .vercel/output");
