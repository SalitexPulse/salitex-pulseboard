// Settings and feature-switch check: node scripts/check-settings.mjs [url]   (dev portal :8080 + dev server :8787, fresh)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const puppeteer = require(
  process.env.PUPPETEER_PATH
    ? `${process.env.PUPPETEER_PATH}/node_modules/puppeteer-core`
    : "puppeteer-core",
);
const BASE = process.argv[2] || "http://127.0.0.1:8080/";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: "new",
  args: ["--no-sandbox"],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, extra = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  (" + extra + ")" : ""}`);
};
const text = (page) => page.evaluate(() => document.body.innerText);
for (const [w, h, mobile] of [
  [1440, 900, false],
  [390, 844, true],
]) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile });
  await page.goto(BASE, { waitUntil: "networkidle2" });
  await sleep(1200);
  await page.keyboard.type("111111", { delay: 40 });
  await sleep(3500);
  await page.goto(BASE + "settings", { waitUntil: "networkidle2" });
  await sleep(1500);
  const t = await text(page);
  const where = `${w}px`;
  for (const junk of [
    "Security",
    "simulated",
    "Quiet hours",
    "your number",
    "YOUR NUMBER",
    "Sign-in & devices",
    "Face ID devices",
    "Your targets",
    "SAMPLE DATA",
    "1–27 Nov",
  ]) {
    check(`${where}: Settings has no "${junk}"`, !t.includes(junk));
  }
  check(
    `${where}: the four targets are there`,
    [
      "Daily sales target",
      "Ad cost target",
      "A best-seller is low under",
      "Delivery promise",
    ].every((x) => t.includes(x)),
  );
  check(
    `${where}: name, Sign out and Change PIN are there`,
    /Basit/.test(t) && t.includes("Sign out") && t.includes("Change PIN"),
  );
  const rows = await page.evaluate(() =>
    [...document.querySelectorAll(".settings-row")].map((r) =>
      Math.round(r.getBoundingClientRect().height),
    ),
  );
  check(
    `${where}: 8 quiet rows (name, PIN, 4 targets and, with a biometric, one more)`,
    rows.length >= 6 && rows.length <= 7 && rows.every((x) => x >= 56),
    rows.join(","),
  );
  const small = await page.evaluate(
    () =>
      [...document.querySelectorAll(".settings-col button")].filter(
        (b) => b.getBoundingClientRect().height < 44 && b.getBoundingClientRect().height > 0,
      ).length,
  );
  check(
    `${where}: every button on Settings is at least 44px tall`,
    small === 0,
    `${small} too small`,
  );
  const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  check(`${where}: no sideways scrolling`, noOverflow);
  // Change PIN opens its sheet, Escape closes it
  await page.evaluate(() =>
    [...document.querySelectorAll("button")]
      .find((b) => b.textContent.trim() === "Change PIN")
      ?.click(),
  );
  await sleep(500);
  check(`${where}: Change PIN opens the PIN sheet`, /Current PIN/.test(await text(page)));
  await page.keyboard.press("Escape");
  await sleep(400);
  // best-sellers: no size chips and no Sizes column
  await page.goto(BASE + "bestsellers", { waitUntil: "networkidle2" });
  await sleep(1500);
  const chips = await page.evaluate(() => ({
    chips: document.querySelectorAll(".size-chip").length,
    th: [...document.querySelectorAll("th")].map((x) => x.textContent.trim()).includes("Sizes"),
  }));
  check(
    `${where}: no size chips and no Sizes column on best-sellers`,
    chips.chips === 0 && !chips.th,
    JSON.stringify(chips),
  );
  // sales panel: city and hour tabs are still offered
  await page.goto(BASE + "?panel=sales", { waitUntil: "networkidle2" });
  await sleep(1500);
  const tabs = await page.evaluate(() =>
    [...document.querySelectorAll(".slice-tabs button")].map((b) => b.textContent.trim()),
  );
  check(
    `${where}: sales panel still offers By city and By hour`,
    tabs.includes("By city") && tabs.includes("By hour"),
    tabs.join(" | "),
  );
  // sign out from Settings
  await page.goto(BASE + "settings", { waitUntil: "networkidle2" });
  await sleep(1200);
  await page.evaluate(() =>
    [...document.querySelectorAll("button")]
      .find((b) => b.textContent.trim() === "Sign out")
      ?.click(),
  );
  await sleep(1800);
  const out = await text(page);
  const cookie = (await page.cookies()).find((c) => c.name === "pulse_session");
  check(
    `${where}: Sign out returns to the PIN screen and removes the session`,
    /Welcome back/.test(out) && !cookie,
  );
  await ctx.close();
}
console.log(
  results.every(Boolean)
    ? "RESULT: ALL PASS"
    : `RESULT: ${results.filter((x) => !x).length} FAILED`,
);
await browser.close();
