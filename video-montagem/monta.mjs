// node monta.mjs amostra b b b...   |   node monta.mjs parte i n   (quadros finais em q/fim)
import { chromium } from "playwright-core";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const [, , modo, ...a] = process.argv;
const BT = 0.7685, V0 = 3.105, FPS = 60, DUR = +(process.env.DUR ?? 23.6);
const T = { html: "text/html", js: "text/javascript", jpg: "image/jpeg", webp: "image/webp", woff2: "font/woff2", ttf: "font/ttf" };
const s = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, "http://x").pathname);
  const f = u.startsWith("/site/") ? path.join(process.env.OUT, u.slice(6)) : path.join(process.cwd(), u);
  if (u.includes("..") || !fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { "content-type": T[f.split(".").pop()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--mute-audio", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on("pageerror", (e) => console.log("ERRO", e.message)); p.on("console", (m) => m.type() === "error" && console.log("CON", m.text(), m.location().url));
await p.goto(`http://127.0.0.1:${s.address().port}/ed/index.html${process.env.EU ? "?eu=" + process.env.EU : ""}`);
await p.waitForFunction(() => window.pronto, null, { timeout: 20000 });
const t0 = Date.now();
if (modo === "amostra") {
  fs.mkdirSync("q/am", { recursive: true });
  for (const [i, x] of a.entries()) { await p.evaluate((v) => window.pinta(v), V0 + +x * BT); await p.screenshot({ path: `q/am/${process.env.PRE ?? "a"}-${String(i).padStart(2, "0")}.jpg`, type: "jpeg", quality: 85 }); }
} else {
  fs.mkdirSync("q/fim", { recursive: true });
  const n = Math.round(DUR * FPS), faixa = modo === "faixa", de = faixa ? +a[0] : Math.floor((n * +a[0]) / +a[1]), ate = faixa ? +a[1] : Math.floor((n * (+a[0] + 1)) / +a[1]);
  for (let i = de; i < ate; i++) { await p.evaluate((v) => window.pinta(v), i / FPS); await p.screenshot({ path: `q/fim/${String(i).padStart(4, "0")}.jpg`, type: "jpeg", quality: 95 }); }
}
console.log(modo, a.join(" "), Math.round((Date.now() - t0) / 1000), "s");
await b.close(); s.close();
