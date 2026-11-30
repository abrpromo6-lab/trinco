/**
 * Esqueleto procedural do Cenouritos (2D, estilo "rubber hose").
 *
 * O corpo é a textura original (chip triangular, recortado sem braços e pernas); braços, pernas,
 * punhos, sapatos e a katana são desenhados em SVG e resolvidos a cada quadro a partir de uma POSE:
 *   raiz (posição no mundo, giro em torno do centro de massa, achatamento) →
 *   pelve (agachamento, transferência de peso) → tronco (inclinação, respiração) →
 *   ombros/quadris → braços e pernas por cinemática inversa de dois ossos (com estica-e-puxa de desenho animado).
 *
 * Coordenadas do "rig" = pixels da arte original (1122 × 1402). O personagem olha para a direita.
 * A GSAP anima os números da pose; `solveRig` transforma a pose em pontos; `createRigRenderer` aplica no SVG.
 */
import { KATANA_GRIP, KATANA_TIP } from "@/components/Katana";

export const RIG_VIEW = { w: 1122, h: 1402 };
/** Recorte do corpo dentro da arte original. */
export const BODY_BOX = { x: 63, y: 310, w: 965, h: 894 };
/** Ponto de apoio entre os pés (origem do boneco no mundo), centro de massa e quadril. */
export const FEET = { x: 550, y: 1322 };
export const COM = { x: 560, y: 880 };
const HIP = { x: 550, y: 1080 };
const SHOULDER_R = { x: 770, y: 800 };
const SHOULDER_L = { x: 292, y: 786 };
const HIP_L = { x: 456, y: 1052 };
const HIP_R = { x: 626, y: 1052 };
const FOOT_L = { x: 388, y: 1288 };
const FOOT_R = { x: 688, y: 1288 };
const ARM = 150; // cada segmento do braço
const LEG = 126; // cada segmento da perna
/** Escala da katana em relação ao desenho dela (1000 de comprimento). */
export const KATANA_SCALE = 1.1;
/** Altura do personagem (topo do corpo até a sola) em fração do menor lado da tela. */
export const CHAR_HEIGHT = 0.34;
/** Linha do chão (onde ele pisa), em fração do menor lado da tela a partir do centro. */
export const GROUND = 0.27;
const CHAR_UNITS = FEET.y - BODY_BOX.y;
/** Olhos (para piscar): centro e raios, nas coordenadas da arte. */
export const EYES = [
  { cx: 470, cy: 616, rx: 54, ry: 60 },
  { cx: 698, cy: 577, rx: 48, ry: 60 },
];
export const SKIN = "#fca504";
export const LIMB = "#341202";

export type Pose = {
  /** posição dos pés no mundo (fração do menor lado da tela, a partir do centro do palco) */
  wx: number;
  wy: number;
  /** salto: progresso 0–1 (parábola) e altura (fração da tela) */
  jp: number;
  jh: number;
  /** giro do corpo inteiro em torno do centro de massa (graus) e achatamento a partir dos pés */
  rot: number;
  sqx: number;
  sqy: number;
  /** agachamento 0–1, inclinação do tronco (graus), deslocamento da pelve (transferência de peso) */
  crouch: number;
  lean: number;
  px: number;
  /** pernas encolhidas no ar 0–1 */
  tuck: number;
  /** pés: deslocamento (y negativo = erguido) e giro do sapato */
  lfx: number;
  lfy: number;
  rfx: number;
  rfy: number;
  lfr: number;
  rfr: number;
  /** mão da katana (coordenadas do tronco), ângulo da lâmina (relativo ao tronco) e comprimento projetado (-1…1) */
  hx: number;
  hy: number;
  k: number;
  kl: number;
  /** mão livre (coordenadas do tronco) */
  lhx: number;
  lhy: number;
  /** olhos semicerrados de esforço 0–1 */
  squint: number;
  /** quanto do "idle" (respiração ampla, balanço) aparece 0–1 */
  idle: number;
  /** rastro em arco: opacidade, abertura (graus), centro (0 = ombro, 1 = centro de massa), sentido */
  trail: number;
  trSpan: number;
  trC: number;
  trDir: number;
  /** rastro horizontal (corte 2): progresso e opacidade */
  tr2: number;
  tr2a: number;
  /** expressão de samurai (1 = sério, 0 = o sorriso original) */
  serious: number;
  /** mãos abertas (para bater uma na outra) 0–1 */
  open: number;
  /** katana solta (cravada no chão): 1 = solta; cabo em (kx, ky) no espaço do boneco, ângulo ka, balanço kw (em torno da ponta) */
  kfree: number;
  kx: number;
  ky: number;
  ka: number;
  kw: number;
  /** visibilidade */
  vis: number;
};

export const STANCE: Pose = {
  wx: -0.2,
  wy: GROUND,
  jp: 0,
  jh: 0,
  rot: 0,
  sqx: 1,
  sqy: 1,
  crouch: 0.18,
  lean: 0,
  px: 0,
  tuck: 0,
  lfx: -35,
  lfy: 0,
  rfx: 35,
  rfy: 0,
  lfr: 0,
  rfr: 0,
  hx: 960,
  hy: 700,
  k: -62,
  kl: 1,
  lhx: 330,
  lhy: 905,
  squint: 0,
  idle: 1,
  trail: 0,
  trSpan: 0,
  trC: 0,
  trDir: 1,
  tr2: 0,
  tr2a: 0,
  serious: 1,
  open: 0,
  kfree: 0,
  kx: 0,
  ky: 0,
  ka: 90,
  kw: 0,
  vis: 0,
};

/* ───── matemática 2D (matriz SVG [a b c d e f]) ───── */
type Pt = { x: number; y: number };
type Mat = [number, number, number, number, number, number];
const mul = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
const tr = (x: number, y: number): Mat => [1, 0, 0, 1, x, y];
const rotAt = (deg: number, c: Pt): Mat => {
  const r = (deg * Math.PI) / 180;
  const cs = Math.cos(r);
  const sn = Math.sin(r);
  return mul(tr(c.x, c.y), mul([cs, sn, -sn, cs, 0, 0], tr(-c.x, -c.y)));
};
const scaleAt = (sx: number, sy: number, c: Pt): Mat => mul(tr(c.x, c.y), mul([sx, 0, 0, sy, 0, 0], tr(-c.x, -c.y)));
const ap = (m: Mat, p: Pt): Pt => ({ x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const f = (n: number) => n.toFixed(1);
const matStr = (m: Mat) => `matrix(${m.map((v, i) => (i < 4 ? v.toFixed(4) : v.toFixed(1))).join(" ")})`;

/** Cinemática inversa de dois ossos; se o alvo estiver longe demais, o membro estica (desenho animado). */
function ik(a: Pt, b: Pt, l1: number, l2: number, bend: number): Pt {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.max(1e-3, Math.hypot(dx, dy));
  const reach = l1 + l2;
  if (d >= reach * 0.999) return { x: a.x + dx / 2, y: a.y + dy / 2 };
  const da = Math.max(d, Math.abs(l1 - l2) + 1);
  const along = (l1 * l1 - l2 * l2 + da * da) / (2 * da);
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  return { x: a.x + (dx / d) * along - (dy / d) * h * bend, y: a.y + (dy / d) * along + (dx / d) * h * bend };
}
/** Curva suave (quadrática) que passa pelo cotovelo/joelho. */
const hose = (a: Pt, j: Pt, b: Pt) => `M${f(a.x)} ${f(a.y)} Q${f(2 * j.x - (a.x + b.x) / 2)} ${f(2 * j.y - (a.y + b.y) / 2)} ${f(b.x)} ${f(b.y)}`;

export type Solved = {
  root: Mat;
  torso: Mat;
  body: Mat;
  armR: string;
  armL: string;
  legL: string;
  legR: string;
  handR: Pt;
  handL: Pt;
  footL: Mat;
  footR: Mat;
  katana: Mat;
  free: boolean;
  /** ângulo da lâmina na tela (graus) e pontos da lâmina (coordenadas do SVG) */
  bladeAngle: number;
  grip: Pt;
  tip: Pt;
  shoulderR: Pt;
  com: Pt;
  lift: number;
};

/** Resolve a pose em pontos e matrizes (coordenadas do SVG). `t` em segundos, para respirar/balançar. */
export function solveRig(p: Pose, t = 0): Solved {
  const idle = p.idle;
  const breath = Math.sin(t * 2.6);
  const sway = Math.sin(t * 1.7 + 0.6);
  const root = mul(rotAt(p.rot, COM), scaleAt(p.sqx, p.sqy, FEET));
  const crouch = p.crouch + idle * 0.035 * (1 + Math.sin(t * 2.6 - 0.8));
  const drop = crouch * 120 - p.tuck * 30;
  const torso = mul(root, mul(tr(p.px, drop), rotAt(p.lean + idle * sway * 1.2, HIP)));
  const body = mul(torso, scaleAt(1 - breath * 0.006, 1 + breath * 0.014, HIP));

  // pernas: pés plantados (ou encolhidos no ar)
  const hipL = ap(body, HIP_L);
  const hipR = ap(body, HIP_R);
  const tuckL = ap(torso, { x: HIP_L.x - 40, y: HIP_L.y + 150 });
  const tuckR = ap(torso, { x: HIP_R.x + 40, y: HIP_R.y + 150 });
  const fl0 = ap(root, { x: FOOT_L.x + p.lfx, y: FOOT_L.y + p.lfy });
  const fr0 = ap(root, { x: FOOT_R.x + p.rfx, y: FOOT_R.y + p.rfy });
  const footLp = { x: lerp(fl0.x, tuckL.x, p.tuck), y: lerp(fl0.y, tuckL.y, p.tuck) };
  const footRp = { x: lerp(fr0.x, tuckR.x, p.tuck), y: lerp(fr0.y, tuckR.y, p.tuck) };
  const kneeL = ik(hipL, footLp, LEG, LEG, 1);
  const kneeR = ik(hipR, footRp, LEG, LEG, -1);
  const rootAngle = p.rot;
  const footL = mul(tr(footLp.x, footLp.y), rotAt(rootAngle + p.lfr - p.tuck * 25, { x: 0, y: 0 }));
  const footR = mul(tr(footRp.x, footRp.y), rotAt(rootAngle + p.rfr + p.tuck * 25, { x: 0, y: 0 }));

  // braços
  const shR = ap(body, SHOULDER_R);
  const shL = ap(body, SHOULDER_L);
  const handR = ap(torso, { x: p.hx, y: p.hy + idle * breath * 6 });
  const handL = ap(torso, { x: p.lhx, y: p.lhy + idle * breath * 8 });
  const elbowR = ik(shR, handR, ARM, ARM, 1);
  const elbowL = ik(shL, handL, ARM, ARM, 1);

  // katana: o cabo na mão, ângulo do tronco + o da lâmina (ou solta, cravada no chão)
  const free = p.kfree > 0.5;
  const bladeAngle = free ? p.ka + p.kw : p.k + p.lean + p.rot + idle * sway * 2.5;
  const shape = mul([KATANA_SCALE * (free ? 1 : p.kl), 0, 0, KATANA_SCALE * 1.55, 0, 0], tr(-KATANA_GRIP.x, -KATANA_GRIP.y));
  const TIP = { x: KATANA_TIP.x - 30, y: KATANA_TIP.y + 14 };
  let katana: Mat;
  if (free) {
    const planted = mul(tr(p.kx, p.ky), mul(rotAt(p.ka, { x: 0, y: 0 }), shape));
    // balança em torno da ponta enterrada
    katana = mul(root, mul(rotAt(p.kw, ap(planted, TIP)), planted));
  } else katana = mul(tr(handR.x, handR.y), mul(rotAt(bladeAngle, { x: 0, y: 0 }), shape));
  const tip = ap(katana, TIP);

  return {
    root,
    torso,
    body,
    armR: hose(shR, elbowR, handR),
    armL: hose(shL, elbowL, handL),
    legL: hose(hipL, kneeL, footLp),
    legR: hose(hipR, kneeR, footRp),
    handR,
    handL,
    footL,
    footR,
    katana,
    bladeAngle,
    free,
    grip: handR,
    tip,
    shoulderR: shR,
    com: ap(root, COM),
    lift: p.jh * 4 * p.jp * (1 - p.jp),
  };
}

/** Pixels de tela por unidade da arte, para um palco de menor lado `m`. */
export const rigUnit = (m: number) => (CHAR_HEIGHT * m) / CHAR_UNITS;

/** Ponto do SVG → posição no palco (px, a partir do centro), para a pose dada. */
export function rigToStage(p: Pose, pt: Pt, m: number): Pt {
  const u = rigUnit(m);
  const lift = p.jh * 4 * p.jp * (1 - p.jp);
  return { x: p.wx * m + (pt.x - FEET.x) * u, y: (p.wy - lift) * m + (pt.y - FEET.y) * u };
}

/** Ponto ao longo da lâmina (0 = guarda, 1 = ponta) em coordenadas do palco, e o ângulo da lâmina. */
export function bladeOnStage(p: Pose, frac: number, m: number) {
  const s = solveRig({ ...p, idle: 0 });
  const g = ap(s.katana, { x: 280, y: 66 });
  const pt = { x: lerp(g.x, s.tip.x, frac), y: lerp(g.y, s.tip.y, frac) };
  return { ...rigToStage(p, pt, m), angle: s.bladeAngle };
}

/* ───── piscadas ───── */
function blinkAt(t: number) {
  // piscadas em intervalos irregulares (às vezes duplas)
  const period = 3.4;
  const k = Math.floor(t / period);
  const r = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1;
  const start = k * period + r * 1.8;
  const dt = t - start;
  const one = (x: number) => (x > 0 && x < 0.16 ? Math.sin((x / 0.16) * Math.PI) : 0);
  return Math.max(one(dt), r > 0.7 ? one(dt - 0.24) : 0);
}

type Els = Record<string, SVGElement | undefined>;

/** Aplica a pose resolvida aos elementos do SVG (marcados com data-r). */
export function createRigRenderer(svg: SVGSVGElement) {
  const els: Els = {};
  svg.querySelectorAll<SVGElement>("[data-r]").forEach((el) => {
    els[el.dataset.r!] = el;
  });
  const set = (name: string, attr: string, v: string) => els[name]?.setAttribute(attr, v);
  let last = "";

  return (p: Pose, t: number, m: number, wrap: HTMLElement) => {
    const s = solveRig(p, t);
    const u = rigUnit(m);
    // boneco no mundo (z > 0: fica na frente das cenouras na cena 3D)
    const x = p.wx * m;
    const y = (p.wy - s.lift) * m;
    wrap.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 60px)`;
    wrap.style.opacity = p.vis.toFixed(3);
    const size = `${(RIG_VIEW.w * u).toFixed(1)}|${m}`;
    if (size !== last) {
      last = size;
      svg.style.width = `${(RIG_VIEW.w * u).toFixed(1)}px`;
      svg.style.height = `${(RIG_VIEW.h * u).toFixed(1)}px`;
      svg.style.left = `${(-FEET.x * u).toFixed(1)}px`;
      svg.style.top = `${(-FEET.y * u).toFixed(1)}px`;
    }
    if (p.vis <= 0.001) return;

    set("body", "transform", matStr(s.body));
    set("katana", "transform", matStr(s.katana));
    // katana cravada: a parte enterrada some abaixo do chão
    set("groundClip", "height", s.free ? f(3000 + ap(s.root, { x: 0, y: FEET.y + 8 }).y) : "9000");
    for (const [name, d] of [
      ["armR", s.armR],
      ["armL", s.armL],
      ["legL", s.legL],
      ["legR", s.legR],
    ] as const) {
      set(name, "d", d);
      set(`${name}H`, "d", d);
      if (name.startsWith("arm")) {
        set(`${name}F`, "d", d);
        set(`${name}FH`, "d", d);
      }
    }
    set("footL", "transform", matStr(s.footL));
    set("footR", "transform", matStr(s.footR));
    set("fistR", "transform", `translate(${f(s.handR.x)} ${f(s.handR.y)}) rotate(${f(s.free ? p.rot - 24 * p.open : s.bladeAngle)})`);
    set("fistL", "transform", `translate(${f(s.handL.x)} ${f(s.handL.y)}) rotate(${f(p.rot + 24 * p.open)})`);
    // punho fechado ↔ mão aberta
    const open = Math.min(1, Math.max(0, p.open));
    for (const side of ["L", "R"]) {
      set(`fist${side}c`, "opacity", (1 - open).toFixed(3));
      set(`fist${side}o`, "opacity", open.toFixed(3));
    }
    set("armsFront", "opacity", open.toFixed(3));
    // rosto: sério de samurai ↔ sorriso original
    set("serious", "opacity", Math.min(1, Math.max(0, p.serious)).toFixed(3));

    // sombra no chão: fica no chão durante o salto, menor e mais clara quanto mais alto ele está
    const air = Math.max(0, GROUND - (p.wy - s.lift));
    const k = Math.min(1, air / 0.35);
    const sx = FEET.x + (p.px + (p.lfx + p.rfx) / 2) * (1 - p.tuck);
    set("shadow", "transform", `translate(${f(sx)} ${f(FEET.y + (air * m) / u)}) scale(${(1 - k * 0.55).toFixed(3)} 1)`);
    set("shadow", "opacity", (0.42 * (1 - k * 0.75)).toFixed(3));

    // olhos: piscada + esforço
    // pálpebras: piscada, esforço e, no rosto sério, olhar semicerrado e inclinado para dentro (cara de bravo)
    const lid = Math.max(blinkAt(t), p.squint * 0.45, p.serious * 0.3);
    EYES.forEach((e, i) => {
      const top = e.cy - e.ry - 40;
      const bottom = e.cy - e.ry - 6 + (e.ry * 2 + 30) * lid;
      set(`lid${i}`, "height", f(bottom - top));
      set(`lash${i}`, "y", f(bottom - 6));
      set(`lash${i}`, "opacity", lid > 0.04 ? "1" : "0");
      set(`lidg${i}`, "transform", `rotate(${f((i ? -1 : 1) * 17 * Math.min(1, p.serious))} ${e.cx} ${e.cy})`);
    });

    // rastro em arco (cortes 1 e 3)
    if (p.trail > 0.01 && p.trSpan > 2) {
      const c = p.trC > 0.5 ? s.com : s.shoulderR;
      const r1 = Math.hypot(s.tip.x - c.x, s.tip.y - c.y);
      const r0 = r1 * 0.68;
      const a1 = Math.atan2(s.tip.y - c.y, s.tip.x - c.x);
      const span = (p.trSpan * Math.PI) / 180;
      const n = 16;
      const outer: string[] = [];
      const inner: string[] = [];
      for (let i = 0; i <= n; i++) {
        const u2 = i / n;
        const a = a1 - p.trDir * span * u2;
        const ri = r1 - (r1 - r0) * (1 - u2) * (1 - u2 * 0.35);
        outer.push(`${f(c.x + Math.cos(a) * r1)} ${f(c.y + Math.sin(a) * r1)}`);
        inner.unshift(`${f(c.x + Math.cos(a) * ri)} ${f(c.y + Math.sin(a) * ri)}`);
      }
      set("trail", "d", `M${outer.join(" L")} L${inner.join(" L")} Z`);
      set("trail", "opacity", (p.trail * 0.5).toFixed(3));
      // fio brilhante na borda do arco (só a parte mais recente)
      set("trailEdge", "d", `M${outer.slice(0, 11).join(" L")}`);
      set("trailEdge", "opacity", (p.trail * 0.95).toFixed(3));
    } else {
      set("trail", "opacity", "0");
      set("trailEdge", "opacity", "0");
    }

    // rastro horizontal (corte 2): elipse "deitada" passando na frente do corpo
    if (p.tr2a > 0.01) {
      const c = ap(s.root, { x: 760, y: 1010 });
      const rx = 1180;
      const ry = 150;
      const head = Math.PI - Math.PI * Math.min(1.1, p.tr2);
      const tail = Math.min(Math.PI, head + Math.PI * 0.55);
      const n = 16;
      const outer: string[] = [];
      const inner: string[] = [];
      for (let i = 0; i <= n; i++) {
        const u2 = i / n;
        const a = lerp(head, tail, u2);
        const w = 1 - (1 - u2) * 0.16;
        outer.push(`${f(c.x + Math.cos(a) * rx)} ${f(c.y + Math.sin(a) * ry)}`);
        inner.unshift(`${f(c.x + Math.cos(a) * rx * w)} ${f(c.y + Math.sin(a) * ry * w - (1 - u2) * 46)}`);
      }
      set("trail2", "d", `M${outer.join(" L")} L${inner.join(" L")} Z`);
      set("trail2", "opacity", (p.tr2a * 0.7).toFixed(3));
    } else set("trail2", "opacity", "0");
  };
}
