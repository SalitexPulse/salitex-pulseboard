// After `npm run build`: every URL the service worker precaches must exist in the files we serve.
// A single 404 makes the worker fail to install, and then offline mode silently never works.
//   node scripts/check-sw.mjs            (checks dist/sw.js against .output/public)
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const swFile = process.argv[2] || "dist/sw.js";
const served = process.argv[3] || ".output/public";
if (!existsSync(swFile)) {
  console.error(`No ${swFile}. Run npm run build first.`);
  process.exit(1);
}
const urls = [...readFileSync(swFile, "utf8").matchAll(/url:"([^"]+)"/g)].map((m) => m[1]);
const bad = urls.filter(
  (u) => u.startsWith("client/") || !existsSync(join(served, u.split("?")[0])),
);
console.log(`${urls.length} precached files, ${bad.length} missing`);
for (const u of bad.slice(0, 20)) console.log("  missing:", u);
process.exit(bad.length ? 1 : 0);
