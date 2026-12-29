// base: serve o site exportado e abre com relógio controlado (cada quadro é exato)
import { chromium } from "playwright-core";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
export const RAIZ = process.env.OUT;
const T = { html: "text/html", js: "text/javascript", css: "text/css", webp: "image/webp", woff2: "font/woff2", svg: "image/svg+xml", mp4: "video/mp4", json: "application/json", txt: "text/plain", ico: "image/x-icon", png: "image/png" };
export function servidor() {
  return new Promise((ok) => {
    const s = http.createServer((q, r) => {
      let f = path.join(RAIZ, decodeURIComponent(new URL(q.url, "http://x").pathname));
      if (f.endsWith(path.sep)) f += "index.html";
      if (!f.startsWith(path.resolve(RAIZ)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.writeHead(404).end();
      const b = fs.readFileSync(f);
      const g = /bytes=(\d+)-(\d*)/.exec(q.headers.range || "");
      const h = { "content-type": T[f.split(".").pop()] || "application/octet-stream", "accept-ranges": "bytes" };
      if (g) { const a = +g[1], z = g[2] ? +g[2] : b.length - 1; r.writeHead(206, { ...h, "content-range": `bytes ${a}-${z}/${b.length}`, "content-length": z - a + 1 }); return r.end(b.subarray(a, z + 1)); }
      r.writeHead(200, { ...h, "content-length": b.length }); r.end(b);
    });
    s.listen(0, "127.0.0.1", () => ok(s));
  });
}
export const relogio = () => {
  let agora = 0; let id = 0; const base = Date.now(); let fila = new Map(); let tempos = new Map();
  let sem = 7; Math.random = () => ((sem = (sem * 16807) % 2147483647) - 1) / 2147483646;
  const D = Date;
  window.__real = { raf: window.requestAnimationFrame.bind(window), st: window.setTimeout.bind(window) };
  performance.now = () => agora;
  window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(base + agora); } static now() { return base + agora; } };
  window.requestAnimationFrame = (f) => (fila.set(++id, f), id);
  window.cancelAnimationFrame = (i) => fila.delete(i);
  window.setTimeout = (f, ms = 0, ...a) => (tempos.set(++id, { f, a, t: agora + (+ms || 0) }), id);
  window.setInterval = (f, ms = 0, ...a) => (tempos.set(++id, { f, a, t: agora + (+ms || 0), cada: Math.max(4, +ms || 0) }), id);
  window.clearTimeout = window.clearInterval = (i) => tempos.delete(i);
  window.__passo = (dt) => {
    agora += dt;
    for (const [i, t] of [...tempos]) if (t.t <= agora && tempos.has(i)) { t.cada ? (t.t = agora + t.cada) : tempos.delete(i); try { typeof t.f === "function" && t.f(...t.a); } catch (e) { console.error(e); } }
    for (const a of document.getAnimations()) { if (a.playState === "running") a.pause(); if (a.playState === "paused" && !a.__fim) { const e = a.effect?.getComputedTiming().endTime; const n = (a.currentTime ?? 0) + dt; if (typeof e === "number" && n >= e) { a.__fim = 1; try { a.finish(); } catch {} } else a.currentTime = n; } }
    const f = fila; fila = new Map();
    for (const x of f.values()) try { x(agora); } catch (e) { console.error(e); }
  };
};
export async function abre(w, h, esc, extra = {}) {
  const s = await servidor();
  const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--mute-audio", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--hide-scrollbars"] });
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: esc, ...extra });
  p.on("pageerror", (e) => console.log("ERRO", e.message));
  await p.addInitScript(relogio);
  await p.goto(`http://127.0.0.1:${s.address().port}/`);
  await p.addStyleTag({ content: "html{scroll-behavior:auto!important}" });
  const passo = (dt = 1000 / 30) => p.evaluate((d) => { window.__passo(d); return new Promise((r) => window.__real.raf(() => r())); }, dt);
  const fecha = async () => { await b.close(); s.close(); };
  return { p, passo, fecha };
}
