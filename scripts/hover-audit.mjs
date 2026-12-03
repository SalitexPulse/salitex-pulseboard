// Hover audit (Round 2 · T13): hovers every clickable element on every screen and records, for each piece of text,
// its colour and a screenshot of what is actually behind it. scripts/hover-audit.py then measures the contrast.
//   npm run dev   (in another terminal)   then   node scripts/hover-audit.mjs http://127.0.0.1:5180/ docs/round2/hover
// Needs puppeteer-core (not a project dependency): set PUPPETEER_PATH to its folder, and CHROME to chrome.exe.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const [BASE = "http://127.0.0.1:5180/", OUT = "docs/round2/hover", WIDTH = "1440"] =
  process.argv.slice(2);
const require = createRequire(import.meta.url);
const puppeteer = require(
  process.env.PUPPETEER_PATH
    ? `${process.env.PUPPETEER_PATH}/node_modules/puppeteer-core`
    : "puppeteer-core",
);
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MOBILE = Number(WIDTH) < 760;
const TARGETS =
  "a, button, [role=button], [role=tab], tbody tr, .metric-tile, .interactive-card, .alert-item, .nav-link, .pin-key, .locked-card, .rail-icon, .chip-button, label.switch-row";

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
    ],
  },
  Ahmed: {
    pin: "222222",
    paths: [
      "",
      "fabric",
      "warehouse",
      "capital",
      "alerts",
      "settings",
      "?panel=fabric",
      "?panel=outlets",
    ],
  },
};
mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox"],
});
const records = [];
let n = 0;

async function collect(page, label) {
  // with a side panel open only the panel can be hovered (the page behind it is blurred and covered)
  const inPanel = label.includes("?panel");
  const selector = inPanel
    ? TARGETS.split(", ")
        .map((t) => `.detail-panel ${t}`)
        .join(", ")
    : TARGETS;
  const handles = (await page.$$(selector)).slice(0, 60);
  const seen = new Set();
  for (const h of handles) {
    const info = await h.evaluate((el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) return null;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || cs.pointerEvents === "none")
        return null;
      const key = `${el.tagName}.${el.className}|${(el.innerText || "").trim().slice(0, 30)}`;
      return { key };
    });
    if (!info || seen.has(info.key)) continue;
    seen.add(info.key);
    try {
      // bring it to the middle of the screen: away from the floating bar and the header that overlap the edges
      await h.evaluate((el) => el.scrollIntoView({ block: "center", inline: "nearest" }));
      await sleep(120);
      await h.hover();
      await sleep(330); // let the hover transition finish
      const d = await h.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const x0 = Math.max(0, Math.floor(r.left)),
          y0 = Math.max(0, Math.floor(r.top));
        const w = Math.min(innerWidth - x0, Math.ceil(r.width)),
          hgt = Math.min(innerHeight - y0, Math.ceil(r.height));
        const kids = [];
        // the browser reports many colours as oklch(); drawing one pixel and reading it back gives plain sRGB
        const cv = document.createElement("canvas");
        cv.width = cv.height = 1;
        const ctx2d = cv.getContext("2d", { willReadFrequently: true });
        const srgb = (css) => {
          ctx2d.clearRect(0, 0, 1, 1);
          ctx2d.fillStyle = css;
          ctx2d.fillRect(0, 0, 1, 1);
          const [r, g, b, a] = ctx2d.getImageData(0, 0, 1, 1).data;
          return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
        };
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          const t = node.textContent.trim();
          if (!t) continue;
          const p = node.parentElement;
          const range = document.createRange();
          range.selectNodeContents(node);
          const rr = range.getBoundingClientRect();
          if (rr.width < 2 || rr.height < 2) continue;
          const cs = getComputedStyle(p);
          if (cs.visibility === "hidden" || Number(cs.opacity) < 0.05) continue;
          kids.push({
            text: t.slice(0, 40),
            color: srgb(cs.color),
            fs: parseFloat(cs.fontSize),
            fw: Number(cs.fontWeight),
            x: Math.round(rr.left - x0),
            y: Math.round(rr.top - y0),
            w: Math.round(rr.width),
            h: Math.round(rr.height),
          });
        }
        const sel =
          el.tagName.toLowerCase() +
          (el.className && typeof el.className === "string"
            ? "." + el.className.trim().split(/\s+/).slice(0, 3).join(".")
            : "");
        return { sel, x0, y0, w, h: hgt, kids, sx: window.scrollX, sy: window.scrollY };
      });
      if (!d.kids.length || d.w < 4 || d.h < 4) continue;
      const file = `${OUT}/el_${String(++n).padStart(4, "0")}.png`;
      await page.screenshot({
        path: file,
        clip: { x: d.x0 + d.sx, y: d.y0 + d.sy, width: d.w, height: d.h },
      });
      records.push({ where: label, sel: d.sel, file, kids: d.kids });
    } catch {
      /* element moved or closed while hovering: skip it */
    }
  }
  await page.mouse.move(2, 2);
}

for (const [who, cfg] of Object.entries(SCREENS)) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({
    width: Number(WIDTH),
    height: MOBILE ? 844 : 900,
    isMobile: MOBILE,
    hasTouch: MOBILE,
  });
  await page.goto(BASE, { waitUntil: "networkidle2" });
  await sleep(1500);
  if (who === "Basit") await collect(page, "login"); // the keypad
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
    await sleep(1400);
    await collect(page, `${who} /${p}`);
  }
  await ctx.close();
}
await browser.close();
writeFileSync(`${OUT}/records.json`, JSON.stringify(records));
console.log(`${records.length} hovered elements recorded in ${OUT}`);
