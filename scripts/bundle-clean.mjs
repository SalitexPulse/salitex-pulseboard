// Fails if any real number from the private report appears in the code we ship or publish.
//   node scripts/bundle-clean.mjs            (run after `npm run build`; also scans the tracked source)
// The real numbers are read from ../private_data/report-*.json (never in git). Without that folder
// (for example on Vercel) there is nothing to compare against, so the check is skipped with a notice.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";

const PRIVATE = "../private_data";
if (!existsSync(PRIVATE)) {
  console.log("bundle-clean: ../private_data not found, nothing to compare against (skipped).");
  process.exit(0);
}
const numbers = new Set();
const collect = (v) => {
  if (typeof v === "number" && Number.isFinite(v) && Math.abs(v) >= 100_000 && Number.isInteger(v))
    numbers.add(Math.abs(v));
  else if (Array.isArray(v)) v.forEach(collect);
  else if (v && typeof v === "object") Object.values(v).forEach(collect);
};
for (const f of readdirSync(PRIVATE).filter((f) => /^report-.*\.json$/.test(f)))
  collect(JSON.parse(readFileSync(join(PRIVATE, f), "utf8")));
if (!numbers.size) {
  console.log("bundle-clean: no report numbers found in ../private_data (skipped).");
  process.exit(0);
}
const needles = [...numbers].flatMap((n) => [String(n), n.toLocaleString("en-US")]);

const files = [];
const walk = (dir) => {
  if (!existsSync(dir)) return;
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else files.push(p);
  }
};
// what ships: the build output (SSR bundle and PWA files)
for (const d of ["dist", ".output", ".vercel/output"]) walk(d);
const built = files.length;
// what gets published: every file git tracks or would track (private and ignored folders excluded)
let tracked = [];
try {
  tracked = execSync("git ls-files --cached --others --exclude-standard", { encoding: "utf8" })
    .split("\n")
    .filter(Boolean)
    .filter((f) => !/(^|\/)(package-lock\.json|bun\.lock)$/.test(f));
} catch {
  /* not a git checkout */
}
const all = [...files, ...tracked];
const hits = [];
for (const f of all) {
  let text;
  try {
    if (statSync(f).size > 15_000_000) continue;
    text = readFileSync(f, "latin1");
  } catch {
    continue;
  }
  const found = needles.filter((n) =>
    new RegExp(`(?<![0-9,.])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![0-9])`).test(text),
  );
  if (found.length) hits.push(`${f}: ${found.length} real number(s)`);
}
console.log(
  `bundle-clean: ${numbers.size} real numbers checked against ${built} built files and ${tracked.length} source files.`,
);
if (hits.length) {
  console.error("FOUND real numbers where they must not be:\n  " + hits.slice(0, 20).join("\n  "));
  process.exit(1);
}
console.log("bundle-clean: clean.");
