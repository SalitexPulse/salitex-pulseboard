// Draws the app icon (the Salitex leaf on a rose tile) and writes every size the browser and phones ask for.
//   PUPPETEER_PATH=<folder containing node_modules/puppeteer-core> node scripts/make-icons.mjs
// Writes into public/: icon-master.svg, favicon.svg, favicon-32.png, icon-192.png, icon-512.png,
// icon-maskable-512.png (full-bleed, leaf inside the safe zone), apple-touch-icon.png (180, full-bleed).
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const puppeteer = require(
  process.env.PUPPETEER_PATH
    ? `${process.env.PUPPETEER_PATH}/node_modules/puppeteer-core`
    : "puppeteer-core",
);
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";

// the leaf is path 8 of public/salitex-logo.svg, the mark above the "I" (viewBox 135.6 2.2 17.6 12.6)
const LEAF = "M136.66,3.05h9.17s7.14,1.73,6.37,10.8Z";
const art = ({ rounded, leaf }) => {
  const scale = (512 * leaf) / 17.6;
  const w = 17.6 * scale;
  const h = 12.6 * scale;
  const x = (512 - w) / 2;
  const y = (512 - h) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ee4d86"/><stop offset=".55" stop-color="#c2185b"/><stop offset="1" stop-color="#6c1d5c"/></linearGradient>
<linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs>
<rect width="512" height="512"${rounded ? ' rx="112"' : ""} fill="url(#g)"/>${
    rounded
      ? '\n<rect x="3" y="3" width="506" height="506" rx="109" fill="none" stroke="url(#s)" stroke-width="6"/>'
      : ""
  }
<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(3)}) translate(-135.6 -2.2)"><path d="${LEAF}" fill="#fff"/></g>
</svg>
`;
};
const tile = art({ rounded: true, leaf: 0.6 });
const bleed = art({ rounded: false, leaf: 0.5 });
writeFileSync("public/icon-master.svg", tile);
writeFileSync("public/favicon.svg", tile);

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
const png = async (svg, size, file) => {
  await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
  await page.setContent(
    `<html><body style="margin:0;background:transparent"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}" width="${size}" height="${size}" style="display:block"></body></html>`,
  );
  await page.screenshot({
    path: `public/${file}`,
    omitBackground: true,
    clip: { x: 0, y: 0, width: size, height: size },
  });
  console.log(`wrote public/${file} (${size}x${size})`);
};
await png(tile, 32, "favicon-32.png");
await png(tile, 192, "icon-192.png");
await png(tile, 512, "icon-512.png");
await png(bleed, 512, "icon-maskable-512.png");
await png(bleed, 180, "apple-touch-icon.png");
await browser.close();
