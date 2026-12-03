// Touch audit (Round 2 · T11): on a phone, every clickable thing must be at least 44px tall to tap.
//   node scripts/touch-audit.mjs http://127.0.0.1:5180/        (needs puppeteer-core: set PUPPETEER_PATH and CHROME)
import { createRequire } from "node:module";
const [BASE = "http://127.0.0.1:5180/"] = process.argv.slice(2);
const require = createRequire(import.meta.url);
const puppeteer = require(
  process.env.PUPPETEER_PATH
    ? `${process.env.PUPPETEER_PATH}/node_modules/puppeteer-core`
    : "puppeteer-core",
);
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TARGETS =
  "a, button, [role=button], [role=tab], tbody tr, .metric-tile, .interactive-card, .alert-item, .locked-card, .best-row, .bar-list-row, .journey-row, label.switch-row, .step-btn";
const SCREENS = {
  Basit: {
    pin: "111111",
    paths: [
      "",
      "sales",
      "ads",
      "bestsellers",
      "stock",
      "fulfilment",
      "complaints",
      "reports",
      "settings",
      "?panel=sales",
      "?panel=r-target",
      "?panel=r-days&row=2026-11-27",
      "?panel=r-channels&row=Online",
      "?panel=r-collections",
      "?panel=r-collections&row=NORA%20VOL%202",
      "?panel=r-stock",
      "?panel=orders",
    ],
  },
  Ahmed: {
    pin: "222222",
    paths: ["", "fabric", "warehouse", "capital", "alerts", "settings", "?panel=fabric"],
  },
};
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox"],
});
const small = new Map();
let total = 0;
for (const [who, cfg] of Object.entries(SCREENS)) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(BASE, { waitUntil: "networkidle2" });
  await sleep(1500);
  for (const d of cfg.pin) {
    await page.evaluate(
      (d) =>
        [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === d)?.click(),
      d,
    );
    await sleep(100);
  }
  await sleep(2500);
  await page.evaluate(() =>
    [...document.querySelectorAll("button")].find((b) => /not now/i.test(b.textContent))?.click(),
  );
  await sleep(500);
  for (const p of cfg.paths) {
    await page.goto(BASE + p, { waitUntil: "networkidle2" });
    await sleep(1300);
    const scope = p.includes("?panel") ? ".detail-panel " : "";
    const found = await page.evaluate(
      (sel) => {
        const out = [];
        for (const el of document.querySelectorAll(sel)) {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          if (
            r.width < 4 ||
            r.height < 4 ||
            cs.visibility === "hidden" ||
            cs.display === "none" ||
            cs.pointerEvents === "none"
          )
            continue;
          // inline links inside a sentence are exempt
          if (el.tagName === "A" && cs.display === "inline") continue;
          const name =
            el.tagName.toLowerCase() +
            (typeof el.className === "string" && el.className
              ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".")
              : "");
          out.push({
            name,
            h: Math.round(r.height),
            w: Math.round(r.width),
            text: (el.innerText || el.getAttribute("aria-label") || "").trim().slice(0, 24),
          });
        }
        return out;
      },
      TARGETS.split(", ")
        .map((t) => scope + t)
        .join(", "),
    );
    for (const f of found) {
      total++;
      if (f.h < 44) {
        const k = `${f.name} (${f.h}px)`;
        if (!small.has(k)) small.set(k, { n: 0, where: `${who} /${p}`, text: f.text });
        small.get(k).n++;
      }
    }
  }
  await ctx.close();
}
await browser.close();
console.log(
  `${total} tappable elements measured at 390px; ${[...small.values()].reduce((s, v) => s + v.n, 0)} are under 44px tall.`,
);
for (const [k, v] of [...small].sort((a, b) => b[1].n - a[1].n).slice(0, 30))
  console.log(`${String(v.n).padStart(3)}×  ${k}  e.g. ${v.where} "${v.text}"`);
