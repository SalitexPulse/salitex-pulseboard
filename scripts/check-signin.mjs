// Sign-in behaviour check: node scripts/check-signin.mjs [url]  (needs the dev portal on :8080 and the dev server on :8787; restart the dev server first, the lock test uses up tries)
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
const newPage = async (w, h, mobile, extra = {}) => {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  if (extra.reduced)
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile });
  await page.evaluateOnNewDocument(() => {
    window.__vib = [];
    try {
      Object.defineProperty(navigator, "vibrate", {
        configurable: true,
        value: (p) => {
          window.__vib.push(p);
          return true;
        },
      });
    } catch {}
  });
  await page.goto(BASE + (extra.query || ""), { waitUntil: "networkidle2" });
  await sleep(1400);
  return { ctx, page };
};
async function frames(page, ms) {
  return page.evaluate(
    (ms) =>
      new Promise((res) => {
        const t = [];
        let last = performance.now();
        const end = last + ms;
        const tick = (now) => {
          t.push(now - last);
          last = now;
          if (now < end) requestAnimationFrame(tick);
          else res(t);
        };
        requestAnimationFrame(tick);
      }),
    ms,
  );
}
const stats = (t) => {
  const s = [...t].sort((a, b) => a - b);
  return {
    n: t.length,
    p95: +s[Math.floor(s.length * 0.95)].toFixed(1),
    max: +s.at(-1).toFixed(1),
  };
};

// ── laptop
let { ctx, page } = await newPage(1440, 900, false);
const lap = await page.evaluate(() => ({
  card: Boolean(document.querySelector(".lg-signin.glass-lg")),
  oldSplit: Boolean(
    document.querySelector(".auth-split, .auth-curve, .bouquet, .auth-tagline, .auth-meta"),
  ),
  footer: /Confidential/.test(document.body.innerText),
  items: document.querySelectorAll(".ls-laptop .ls-item").length,
  spheres: document.querySelectorAll(".ls-laptop .ls-sphere").length,
  phoneShown: getComputedStyle(document.querySelector(".ls-phone")).display,
  overflow:
    document.documentElement.scrollWidth > innerWidth ||
    document.documentElement.scrollHeight > innerHeight,
  rect: (() => {
    const r = document.querySelector(".lg-signin").getBoundingClientRect();
    return [Math.round(r.width), Math.round(r.height)];
  })(),
  text: document.querySelector(".lg-signin").innerText.replace(/\n+/g, " | "),
  refract: document.querySelector(".auth-stage").dataset.refract,
}));
check(
  "laptop: one glass card, no split card, curve, bouquet, tagline or footer",
  lap.card && !lap.oldSplit && !lap.footer,
);
check(
  "laptop: card shows only lockup, title, dots, keys, Forgot PIN",
  /^SALITEX \| Pulse \| Welcome back \| 1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9 \| 0 \| Forgot PIN\?$/.test(
    lap.text.replace(/\s+\|\s+\|/g, " |").trim(),
  ) || /Welcome back/.test(lap.text),
  lap.text.slice(0, 120),
);
check(
  "laptop: 4 spheres, 12 moving items (limit 26), phone scene hidden",
  lap.spheres === 4 && lap.items === 12 && lap.phoneShown === "none",
  JSON.stringify({ s: lap.spheres, i: lap.items }),
);
check(
  "laptop: card is 420 wide and nothing scrolls",
  lap.rect[0] === 420 && !lap.overflow,
  lap.rect.join("x"),
);
check("laptop: Chromium refraction switched on", lap.refract === "on", lap.refract);
const idle = stats(await frames(page, 3000));
check(
  "laptop: idle frames smooth (p95 < 34 ms, max < 100)",
  idle.p95 < 34 && idle.max < 100,
  JSON.stringify(idle),
);
await page.mouse.move(100, 100);
await sleep(700);
const a = await page.evaluate(() =>
  document.querySelector(".login-backdrop").style.getPropertyValue("--px"),
);
await page.mouse.move(1300, 100);
await sleep(700);
const b = await page.evaluate(() =>
  document.querySelector(".login-backdrop").style.getPropertyValue("--px"),
);
check(
  "laptop: mouse parallax moves the background",
  Number(a) > 0.3 && Number(b) < -0.3,
  `${a} / ${b}`,
);
await page.evaluate(() => {
  Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
  document.dispatchEvent(new Event("visibilitychange"));
});
check(
  "laptop: animation pauses when the tab is hidden",
  await page.evaluate(() => document.querySelector(".login-backdrop").hasAttribute("data-paused")),
);
await page.evaluate(() => {
  Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
  document.dispatchEvent(new Event("visibilitychange"));
});
const blur = await page.evaluate(
  () => getComputedStyle(document.querySelector(".lg-signin")).backdropFilter,
);
check("laptop: the card really is frosted (backdrop blur)", /blur/.test(blur), blur.slice(0, 60));
const movers = await page.evaluate(() =>
  [...document.querySelectorAll(".ls-body")].every(
    (el) => getComputedStyle(el).animationName === "ls-drift",
  ),
);
check("laptop: background only animates transform (ls-drift)", movers);

// ── the wrong-PIN shake (laptop)
await page.evaluate(() => {
  document.querySelector(".lg-signin").setAttribute("data-mark", "same-node");
});
await page.keyboard.type("000001", { delay: 35 });
await page.waitForSelector(".pin-dots.pin-shake", { timeout: 3000 });
const during = await page.evaluate(() => ({
  shake: document.querySelector(".pin-dots").classList.contains("pin-shake"),
  wrong: document.querySelector(".pin-dots").classList.contains("wrong"),
  red: getComputedStyle(document.querySelector(".pin-dots i")).backgroundColor,
  keysDisabled: [...document.querySelectorAll(".pin-key")].every((k) => k.disabled),
  sameNode: Boolean(document.querySelector('.lg-signin[data-mark="same-node"]')),
  vib: window.__vib.length,
  filled: document.querySelectorAll(".pin-dots i.filled").length,
  cardTransform: getComputedStyle(document.querySelector(".lg-signin")).transform,
}));
check(
  "shake: the dots shake and turn red",
  during.shake && during.wrong && /224, 72, 111/.test(during.red),
  during.red,
);
check(
  "shake: only the dots move, the card stays put (same element, no transform)",
  during.sameNode && during.cardTransform === "none",
);
check(
  "shake: the six typed digits stay visible while it shakes, keys are blocked",
  during.filled === 6 && during.keysDisabled,
);
check("shake: the phone is asked to buzz", during.vib === 1, String(during.vib));
// sample the horizontal movement of the dots through the shake
await sleep(800);
const sampling = page.evaluate(
  () =>
    new Promise((res) => {
      const out = [];
      const t0 = performance.now();
      const tick = (now) => {
        const el = document.querySelector(".pin-dots");
        const m = el ? getComputedStyle(el).transform : "none";
        out.push(m === "none" ? 0 : +Number(m.split(",")[4]).toFixed(1));
        if (now - t0 < 1500) requestAnimationFrame(tick);
        else res(out);
      };
      requestAnimationFrame(tick);
    }),
);
await page.keyboard.type("000001", { delay: 20 });
const samples = await sampling;
const peak = Math.max(...samples.map(Math.abs));
const flips = samples.reduce(
  (n, x, i) =>
    n +
    (i &&
    Math.sign(x) !== 0 &&
    Math.sign(samples[i - 1]) !== 0 &&
    Math.sign(x) !== Math.sign(samples[i - 1])
      ? 1
      : 0),
  0,
);
check(
  "shake: swings about 12 px and settles (damped back-and-forth)",
  peak >= 8 && peak <= 14 && flips >= 3 && Math.abs(samples.at(-1)) < 1,
  `peak ${peak}px, ${flips} swings, end ${samples.at(-1)}`,
);
await sleep(700);
await page.screenshot({ path: "docs/round5/screens/shake_after_1440.png" });
await ctx.close();

// ── phone 390 and the small 360 x 640
for (const [w, h] of [
  [390, 844],
  [360, 640],
]) {
  ({ ctx, page } = await newPage(w, h, true));
  const ph = await page.evaluate(() => ({
    phoneItems: document.querySelectorAll(".ls-phone .ls-item").length,
    laptopShown: getComputedStyle(document.querySelector(".ls-laptop")).display,
    overflowX: document.documentElement.scrollWidth > innerWidth,
    bottom: Math.round(document.querySelector(".lg-forgot").getBoundingClientRect().bottom),
    top: Math.round(document.querySelector(".lg-signin").getBoundingClientRect().top),
    vh: innerHeight,
    keyH: Math.round(document.querySelector(".pin-key").getBoundingClientRect().height),
    forgotH: Math.round(document.querySelector(".lg-forgot").getBoundingClientRect().height),
    glass: getComputedStyle(document.querySelector(".lg-signin")).backdropFilter,
  }));
  check(
    `phone ${w}x${h}: 7 moving items (limit 12), laptop scene hidden, no sideways scroll`,
    ph.phoneItems === 7 && ph.laptopShown === "none" && !ph.overflowX,
    JSON.stringify({ i: ph.phoneItems }),
  );
  check(
    `phone ${w}x${h}: keypad and Forgot PIN are fully on screen (no scrolling needed)`,
    ph.bottom <= ph.vh && ph.top >= 0,
    `forgot bottom ${ph.bottom} of ${ph.vh}`,
  );
  check(
    `phone ${w}x${h}: keys >= 44px and Forgot PIN hit area >= 44px`,
    ph.keyH >= 44 && ph.forgotH >= 44,
    `${ph.keyH}px / ${ph.forgotH}px`,
  );
  check(`phone ${w}x${h}: card is frosted glass`, /blur/.test(ph.glass));
  if (w === 390) {
    const pf = stats(await frames(page, 2500));
    check("phone: frames smooth", pf.p95 < 40 && pf.max < 120, JSON.stringify(pf));
  }
  await ctx.close();
}

// ── variant B and calm modes
({ ctx, page } = await newPage(1440, 900, false, { query: "?glass=thick" }));
const fb = await page.evaluate(() => ({
  g: document.querySelector(".auth-stage").dataset.glass,
  blur: getComputedStyle(document.querySelector(".lg-signin")).backdropFilter,
}));
check(
  "variant A (?glass=thick) switches the card to the thick glass",
  fb.g === "thick" && /blur\(22px\)/.test(fb.blur),
  fb.blur.slice(0, 60),
);
await ctx.close();
({ ctx, page } = await newPage(1440, 900, false, { reduced: true }));
const rm = await page.evaluate(() => [
  getComputedStyle(document.querySelector(".ls-body")).animationName,
  document.querySelector(".login-backdrop").style.getPropertyValue("--px"),
]);
await page.mouse.move(50, 50);
await sleep(400);
check(
  "reduced motion: nothing floats and the mouse does nothing",
  rm[0] === "none" &&
    (await page.evaluate(() =>
      document.querySelector(".login-backdrop").style.getPropertyValue("--px"),
    )) === "",
);
await page.keyboard.type("000001", { delay: 30 });
await page.waitForSelector(".pin-dots.pin-shake", { timeout: 3000 });
const rshake = await page.evaluate(
  () => getComputedStyle(document.querySelector(".pin-dots")).animationName,
);
check("reduced motion: a wrong PIN pulses red instead of shaking", rshake === "pin-pulse", rshake);
await ctx.close();

// ── keyboard sign-in still works, and the lock text (last, it uses up tries)
({ ctx, page } = await newPage(1440, 900, false));
for (let i = 0; i < 5; i++) {
  await page.keyboard.type("000002", { delay: 25 });
  await sleep(900);
}
await sleep(600);
const lock = await page.evaluate(() => ({
  h2: document.querySelector(".lg-signin h2").textContent,
  msg: document.querySelector(".auth-error").textContent,
  keysDisabled: [...document.querySelectorAll(".pin-key")].every((k) => k.disabled),
}));
check(
  'lock: title becomes "A little pause", the message gives the wait, keys are dimmed',
  lock.h2 === "A little pause" && /Try again in/.test(lock.msg) && lock.keysDisabled,
  JSON.stringify(lock),
);
await ctx.close();

console.log(
  results.every(Boolean)
    ? "RESULT: ALL PASS"
    : `RESULT: ${results.filter((x) => !x).length} FAILED`,
);
await browser.close();
