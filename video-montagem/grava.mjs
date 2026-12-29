// node grava.mjs clipe [amostra]   grava quadros 1080x1920 a 60 por segundo; "amostra" pula quadros para conferir
import { abre } from "./vt.mjs";
import fs from "node:fs";
const [, , nome, am] = process.argv;
const cada = am ? +am : 1;
const DE = +(process.env.DE ?? 0), ATE = +(process.env.ATE ?? 1e9);
// [segundo, rolagem]
const CLIPES = {
  estouro: { ini: 0.3, dur: 1.8, rola: [[0, 0]] },
  abre: { ini: +(process.env.INI ?? 0), dur: 14.6, rola: [[0, 0], [4.3, 0], [5.1, 1120], [5.9, 1330], [9.0, 2330], [9.9, 2820], [10.7, 3250], [11.3, 3640], [12.2, 4180], [13, 4430], [13.7, 4760], [14.6, 4880]] },
  pc: { tela: [1440, 810, 1], pula: 4150, ini: 0.1, dur: 1.7, rola: [[0, 4150], [1.2, 4800], [1.7, 4950]] },
  tampa: { pula: 7050, ini: 1, dur: 2.2, rola: [[0, 7050], [0.75, 7330], [1.25, 8180], [2.2, 8330]] },
  projeto: { pula: 8650, ini: 0.1, dur: 2.2, rola: [[0, 8650], [0.55, 9010], [2.2, 9080]] },
  novo: { pula: 10380, ini: 0.4, dur: 3.2, rola: [[0, 10380], [0.9, 10900], [1.5, 11050], [3.2, 11130]] },
};
const c = CLIPES[nome];
const suave = (a) => a * a * (3 - 2 * a);
const rolagem = (t) => { const r = c.rola; for (let i = 1; i < r.length; i++) if (t <= r[i][0]) { const [t0, y0] = r[i - 1], [t1, y1] = r[i]; const k = (t - t0) / (t1 - t0); return y0 + (y1 - y0) * (nome === "abre" && t > 5.1 ? k : suave(k)); } return r.at(-1)[1]; };
const D = `q/${nome}${am ? "-a" : ""}`;
fs.mkdirSync(D, { recursive: true });
const { p, passo, fecha } = await abre(...(c.tela ?? [432, 768, 2.5]));
await p.addStyleTag({ content: "button[aria-label*='som' i],button[aria-pressed][class*='rounded-full'],.intro-root button{visibility:hidden!important}" });
await new Promise((r) => setTimeout(r, 2500));
if (c.pula) {
  for (let i = 0; i < 260; i++) await passo(1000 / 60);
  for (let i = 1; i <= 30; i++) { await p.evaluate((y) => scrollTo(0, y), (c.pula * i) / 30); await passo(1000 / 30); }
}
for (let t = 0; t < c.ini; t += 1 / 60) await passo(1000 / 60);
const n = Math.round(c.dur * 60);
const t0 = Date.now();
for (let i = 0; i < Math.min(n, ATE); i++) {
  await p.evaluate((y) => scrollTo(0, y), rolagem(i / 60));
  await passo(1000 / 60);
  if (i % cada === 0 && i >= DE && i < ATE) await p.screenshot({ path: `${D}/${String(i).padStart(4, "0")}.jpg`, type: "jpeg", quality: 93 });
}
console.log(nome, n, "quadros", Math.round((Date.now() - t0) / 1000), "s");
await fecha();
