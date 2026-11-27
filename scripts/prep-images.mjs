// Gera recortes e versões circulares a partir dos rótulos oficiais em public/images.
// Uso: node scripts/prep-images.mjs
import sharp from 'sharp';
const dir = new URL('../public/images/', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const front = decodeURIComponent(dir + 'rotulo-frontal.webp');
const out = (n) => decodeURIComponent(dir + n);

await sharp(front).extract({ left: 150, top: 560, width: 1000, height: 345 }).webp({ quality: 90 }).toFile(out('chips-rotulo.webp'));
await sharp(front).extract({ left: 360, top: 525, width: 560, height: 400 }).webp({ quality: 92 }).toFile(out('chips-macro.webp'));

const s = 1254;
const mask = Buffer.from(`<svg width="${s}" height="${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${s / 2 - 38}" fill="#fff"/></svg>`);
for (const n of ['rotulo-frontal', 'rotulo-traseiro']) {
  await sharp(out(`${n}.webp`)).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).webp({ quality: 90 }).toFile(out(`${n}-circ.webp`));
}
console.log('ok');
