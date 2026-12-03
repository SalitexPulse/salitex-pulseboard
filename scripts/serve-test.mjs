// Local test helper (not shipped): serves the Node-preset build on :4174 and adds the service worker files from dist/.
//   NITRO_PRESET=node-server npm run build && (PORT=4173 node .output/server/index.mjs &) && node scripts/serve-test.mjs
import http from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const UPSTREAM = { host: "127.0.0.1", port: Number(process.env.UPSTREAM_PORT || 4173) };
const PORT = Number(process.env.PORT || 4174);
http
  .createServer((req, res) => {
    const name = (req.url || "/").split("?")[0].slice(1);
    if (name === "sw.js" || /^workbox-[\w-]+\.js$/.test(name)) {
      const f = join("dist", name);
      if (existsSync(f)) {
        res.writeHead(200, { "Content-Type": "text/javascript", "Cache-Control": "no-cache" });
        return res.end(readFileSync(f));
      }
    }
    const up = http.request(
      { ...UPSTREAM, path: req.url, method: req.method, headers: req.headers },
      (r) => {
        res.writeHead(r.statusCode || 502, r.headers);
        r.pipe(res);
      },
    );
    up.on("error", () => {
      res.writeHead(502);
      res.end("upstream down");
    });
    req.pipe(up);
  })
  .listen(PORT, "127.0.0.1", () => console.log(`test server on http://127.0.0.1:${PORT}`));
