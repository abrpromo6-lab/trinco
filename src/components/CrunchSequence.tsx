"use client";

/**
 * Sequência cinematográfica controlada pela rolagem (GSAP + ScrollTrigger):
 *   1. cenouras em movimento → 2. fatias que viram chips → 3. explosão de crocância → 4. o pote TRINCÔ.
 * Camadas de profundidade: chips reais ao fundo (parallax), migalhas e temperos no ar,
 * e chips que passam rente à câmera nas viradas de ato (costuram uma etapa na outra).
 * O fundo passa de marrom avermelhado → laranja → bege creme, emendando na seção "O produto".
 * Com "reduzir movimento" ativo (ou antes do JavaScript), mostra só a cena final, estática.
 */
import { useEffect, useRef, type CSSProperties } from "react";
import type { PotState } from "@/lib/potState";
import { useLiteMode } from "@/lib/useLiteMode";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { bladeOnStage, createRigRenderer, GROUND, STANCE, type Pose } from "@/lib/cenouritosRig";
import { playSfx, type Sfx } from "@/lib/sfx";
import { CenouritosRig } from "./CenouritosRig";
import { CHIP_IMG, Chip, chipAt, type ChipKind } from "./Chip";
import { Pot3D } from "./Pot3D";
import { SoundToggle } from "./SoundToggle";

/* Fotos reais recortadas (scripts/cutouts.py) */
const IMG = {
  carrot: "/images/real/cenoura.webp",
  slice: "/images/real/fatia.webp",
  texture: "/images/real/textura-chip.webp",
};

const C = {
  maroon900: "#350c05",
  maroon700: "#62190b",
  carrot600: "#d9530f",
  carrot500: "#f2691b",
  cream100: "#f8eedd",
};

const ACTS = [
  { word: "Cenoura", caption: "Tudo começa na cenoura.", dark: true },
  { word: "Chips", caption: "Fatiada, temperada e assada na air fryer.", dark: true },
  { word: "Crocância", caption: "Até chegar no ponto de trincar.", dark: true },
  { word: "TRINCÔ", caption: "A cenoura nunca foi tão crocante.", dark: false },
];
/* Quando cada legenda entra e sai (em "tempo" da linha do tempo). */
const CAPTION_IN = [0.55, 3.75, 5.6, 11.0];
const CAPTION_OUT = [2.25, 4.8, 6.4, null];

/* Cenouras: posição inicial (fora da tela) e posição no primeiro ato, em frações da tela. */
const CARROTS = [
  { sx: -0.75, sy: 0.55, x: -0.3, y: -0.04, s: 1, r: -22, depth: 0, flip: false },
  { sx: 0.8, sy: -0.6, x: 0.28, y: -0.12, s: 0.84, r: 20, depth: 1, flip: true },
  { sx: -0.2, sy: 1.0, x: -0.02, y: 0.1, s: 1.12, r: -6, depth: 0, flip: true },
  { sx: 0.85, sy: 0.75, x: 0.38, y: 0.22, s: 0.62, r: 36, depth: 2, flip: false },
  { sx: -0.85, sy: -0.7, x: -0.4, y: -0.3, s: 0.52, r: -46, depth: 2, flip: true },
];

const SLICES = 10;

/* ───── Cenouritos com a katana (ato 2) ─────
   Três cortes, um em cada cenoura: diagonal, horizontal e, no terceiro, um mortal de 360° no ar.
   A cena ganha espaço na linha do tempo: tudo que começava a partir de MASCOT_AT anda MASCOT_GAP. */
const MASCOT_AT = 3.0;
const MASCOT_GAP = 3.2;
const CUTS = 3;
/* Onde a cenoura é cortada na foto (fração da imagem): raiz laranja, um pouco abaixo do meio. */
const CUT_Y = 0.66;
const CUT_X = 0.24;
const CUT_SCALE = 0.6;
/* Física das metades (fração do menor lado da tela por unidade de tempo da linha do tempo). */
const GRAVITY = 7.5;
const HALVES = [
  // [metade de cima (com as folhas), metade de baixo]: impulso ao longo do corte, para "cima" do corte, giro
  [
    { along: 0.55, up: 1.15, spin: 380 },
    { along: -0.15, up: -0.05, spin: -300 },
  ],
  [
    { along: 0.75, up: 0.95, spin: -320 },
    { along: 0.1, up: -0.1, spin: 420 },
  ],
  [
    { along: 0.35, up: 1.35, spin: 520 },
    { along: -0.45, up: 0.25, spin: -460 },
  ],
];

/* Partículas de cada corte: pedaços de cenoura e migalhas. */
const SPARK_COLORS = ["#f36d1c", "#e2560f", "#ff9a3c", "#ffd08a", "#f36d1c", "#c9430a"];
const SPARKS = (() => {
  const rand = seeded(4242);
  return Array.from({ length: CUTS }, () =>
    Array.from({ length: 16 }, (_, j) => ({
      spread: (rand() - 0.5) * 2.4,
      speed: 0.45 + rand() * 1.15,
      lift: 0.2 + rand() * 0.9,
      size: 0.6 + rand() * 1.6,
      spin: (rand() - 0.5) * 1400,
      life: 0.32 + rand() * 0.3,
      color: SPARK_COLORS[j % SPARK_COLORS.length],
      shape: jaggedPolygon(rand, 5 + Math.floor(rand() * 3), 30, 50),
      lite: j % 2 === 1,
    })),
  );
})();

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Polígono irregular (pedaço quebrado / migalha), em % da caixa. */
function jaggedPolygon(rand: () => number, points: number, rMin: number, rMax: number) {
  return `polygon(${Array.from({ length: points }, (_, k) => {
    const ang = (k / points) * Math.PI * 2 + rand() * 0.5;
    const rr = rMin + rand() * (rMax - rMin);
    return `${(50 + Math.cos(ang) * rr).toFixed(0)}% ${(50 + Math.sin(ang) * rr).toFixed(0)}%`;
  }).join(",")})`;
}

/* Fratura do chip grande: fatias a partir do ponto de impacto, com rachaduras em zigue-zague. */
const SHARDS = (() => {
  const c = [50, 60];
  const border: [number, number][] = [
    [22, 0],
    [60, 0],
    [100, 26],
    [100, 72],
    [80, 100],
    [34, 100],
    [0, 80],
    [0, 32],
  ];
  const corners: Record<number, [number, number] | undefined> = { 1: [100, 0], 3: [100, 100], 5: [0, 100], 7: [0, 0] };
  const jag = border.map(([x, y], i) => {
    const mx = c[0] + (x - c[0]) * 0.48;
    const my = c[1] + (y - c[1]) * 0.48;
    const off = i % 2 ? 4 : -4;
    const len = Math.hypot(x - c[0], y - c[1]);
    return [mx + (-(y - c[1]) / len) * off, my + ((x - c[0]) / len) * off] as [number, number];
  });
  return border.map((p, i) => {
    const n = (i + 1) % border.length;
    const pts: [number, number][] = [c as [number, number], jag[i], p];
    if (corners[i]) pts.push(corners[i]!);
    pts.push(border[n], jag[n]);
    const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length;
    const cy = pts.reduce((s, q) => s + q[1], 0) / pts.length;
    const len = Math.hypot(cx - c[0], cy - c[1]) || 1;
    return {
      clip: `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(",")})`,
      dx: (cx - c[0]) / len,
      dy: (cy - c[1]) / len,
      crack: `M${c[0]} ${c[1]} L${jag[i][0].toFixed(1)} ${jag[i][1].toFixed(1)} L${p[0]} ${p[1]}`,
      // dois pedaços voam na direção da câmera
      toCamera: i === 2 || i === 6,
    };
  });
})();

const SPICE = { paprika: "#b5300d", oregano: "#4d6b25", pepper: "#24140c" };

/* Migalhas e temperos da explosão (alguns voam até a câmera). */
const CRUMBS = (() => {
  const rand = seeded(99);
  return Array.from({ length: 70 }, (_, i) => {
    const kind = i % 5 === 4 ? (i % 3 === 0 ? "oregano" : i % 3 === 1 ? "paprika" : "pepper") : "crumb";
    const near = i % 11 === 0;
    return {
      a: rand() * Math.PI * 2,
      dist: 0.25 + rand() * 0.6,
      size: kind === "crumb" ? 0.7 + rand() * 1.7 : 0.35 + rand() * 0.45,
      rot: rand() * 720 - 360,
      z: near ? 3 + rand() * 2 : 0.6 + rand() * 1.2,
      near,
      dur: 0.8 + rand() * 0.45,
      shape: jaggedPolygon(rand, 5 + Math.floor(rand() * 3), 30, 50),
      kind,
      bx: Math.round(rand() * 100),
      by: Math.round(rand() * 100),
      lite: i % 2 === 1,
    };
  });
})();

/* Camada de profundidade: chips reais em vários planos.
   "near" = passam rente à câmera nas viradas de ato; os demais flutuam ao fundo, em parallax.
   Cada um usa uma das fotos (frontal, inclinado, diagonal, lateral); na explosão, o chip quebrado. */
const FLYERS = (() => {
  const rand = seeded(314);
  const nearTimes = [1.15, 2.3, 3.15, 4.82, 5.25, 6.5, 6.95, 7.55];
  return Array.from({ length: 22 }, (_, i) => {
    const near = i < nearTimes.length;
    const depth = near ? 2.4 + rand() * 1.8 : 0.22 + rand() * 0.85;
    const start = near ? nearTimes[i] : rand() * 2.6;
    const explosion = near && start > 6.4 && start < 7.2;
    const kind: ChipKind = explosion ? "quebrado" : chipAt(i * 3 + 1);
    return {
      near,
      depth,
      start,
      kind,
      dur: near ? 0.7 + rand() * 0.3 : 7.4 - start,
      side: i % 2 ? 1 : -1,
      x0: rand() - 0.5,
      drift: (rand() - 0.5) * 0.35,
      lane: rand(),
      rot0: rand() * 360,
      spin: (rand() > 0.5 ? 1 : -1) * (90 + rand() * 300),
      tx: (rand() - 0.5) * 320,
      ty: (rand() - 0.5) * 320,
      stretch: 0.82 + rand() * 0.4,
      flip: rand() > 0.5,
      size: near ? 13 + rand() * 9 : 8 + rand() * 6,
      lite: (!near && i % 2 === 1) || (near && i % 4 === 3),
    };
  });
})();

/* Chips quebrados que saem da explosão de crocância (com migalhas e temperos). */
const BURST = (() => {
  const rand = seeded(777);
  return Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2 + rand() * 0.5;
    return {
      a,
      dist: 0.32 + rand() * 0.22,
      size: 9 + rand() * 7,
      rot: (rand() - 0.5) * 520,
      rx: (rand() - 0.5) * 220,
      ry: (rand() - 0.5) * 220,
      z: 0.85 + rand() * 0.6,
      flip: rand() > 0.5,
      lite: i % 3 === 2,
    };
  });
})();

/* Chips que orbitam o pote no fechamento (atrás e na frente dele). */
const ORBIT: { x: number; y: number; z: number; rot: number; back: boolean; kind: ChipKind }[] = [
  { x: -0.56, y: -0.02, z: 1.25, rot: -24, back: false, kind: "frontal" },
  { x: 0.55, y: 0.16, z: 1.4, rot: 142, back: false, kind: "quebrado" },
  { x: -0.42, y: -0.3, z: 0.55, rot: 40, back: true, kind: "lateral" },
  { x: 0.44, y: -0.28, z: 0.5, rot: -70, back: true, kind: "diagonal" },
  { x: 0.66, y: -0.08, z: 0.4, rot: 110, back: true, kind: "inclinado" },
  { x: -0.66, y: 0.3, z: 0.45, rot: 196, back: true, kind: "diagonal" },
  { x: -0.5, y: 0.36, z: 1.55, rot: 160, back: false, kind: "inclinado" },
];

/* Migalhas que caem devagar depois que a tampa fecha. */
const SETTLE = (() => {
  const rand = seeded(1618);
  const kinds = ["paprika", "crumb", "oregano", "crumb", "pepper"] as const;
  return Array.from({ length: 18 }, (_, i) => ({
    kind: kinds[i % kinds.length],
    x: (rand() - 0.5) * 1.1,
    depth: 0.5 + rand() * 1.2,
    delay: rand() * 0.9,
    size: 0.35 + rand() * 0.7,
    shape: jaggedPolygon(rand, 5 + Math.floor(rand() * 3), 28, 50),
    rot: (rand() - 0.5) * 540,
    bx: Math.round(rand() * 100),
    by: Math.round(rand() * 100),
  }));
})();

/* Migalhas e temperos no ar durante os três primeiros atos. */
const MOTES = (() => {
  const rand = seeded(2718);
  const kinds = ["crumb", "crumb", "paprika", "oregano", "pepper", "crumb"] as const;
  return Array.from({ length: 34 }, (_, i) => {
    const kind = kinds[i % kinds.length];
    const depth = 0.4 + rand() * 1.6;
    return {
      kind,
      depth,
      x: rand() - 0.5,
      y0: 0.3 + rand() * 0.5,
      rise: 0.6 + depth * 0.7,
      sway: (rand() - 0.5) * 0.08,
      rot: (rand() - 0.5) * 720,
      size: kind === "crumb" ? 0.5 + rand() * 0.9 : 0.25 + rand() * 0.35,
      shape: jaggedPolygon(rand, 5 + Math.floor(rand() * 3), 28, 50),
      bx: Math.round(rand() * 100),
      by: Math.round(rand() * 100),
      blur: depth > 1.6 ? 2.5 : depth < 0.6 ? 1.2 : 0,
      lite: i % 2 === 1,
    };
  });
})();

function particleBackground(kind: string, bx: number, by: number) {
  return kind === "crumb" ? `url(${IMG.texture}) ${bx}% ${by}% / 22vmin` : SPICE[kind as keyof typeof SPICE];
}

/* Pote no início do ato 4: aberto (tampa erguida ao lado), vazio, câmera aberta. */
const POT_OPEN: PotState = { open: 1, fill: 0, frame: 1, yaw: -0.25, sheen: -2 };

export function CrunchSequence() {
  const reduced = useReducedMotion();
  const animated = !reduced;
  // celular/aparelho mais fraco: menos partículas, sem desfoques e sombras em movimento
  const lite = useLiteMode();
  const wc = lite ? "" : "will-change-transform";
  const fx = <T,>(v: T) => (lite ? undefined : v);
  const root = useRef<HTMLElement>(null);
  const potState = useRef<PotState>({ ...POT_OPEN });
  const potApi = useRef<{ render: () => void } | null>(null);

  useEffect(() => {
    if (!animated || !root.current) return;
    let ctx: { revert: () => void } | undefined;
    let cancelled = false;

    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled || !root.current) return;
      gsap.registerPlugin(ScrollTrigger);

      ctx = gsap.context(() => {
        const q = gsap.utils.selector(root);
        const stage = q("[data-stage]")[0] as HTMLElement;
        const W = () => stage.clientWidth;
        const H = () => stage.clientHeight;
        const M = () => Math.min(W(), H());
        const rand = seeded(5);

        const bg = q("[data-bg]");
        const words = q("[data-word]");
        const captions = q("[data-caption]");
        const carrots = q("[data-carrot]");
        const cuts = q("[data-cut]");
        const mascot = q("[data-mascot]")[0] as HTMLElement;
        const rigSvg = mascot.querySelector("svg") as SVGSVGElement;
        const shake = q("[data-shake]");
        const wholes = q("[data-whole]");
        const halves = q("[data-half]");
        const sparks = q("[data-spark]");
        const slices = q("[data-slice]");
        const flips = q("[data-flip]");
        const big = q("[data-bigchip]");
        const cracks = q("[data-cracks]");
        const shards = q("[data-shard]");
        const crumbs = q("[data-crumb]");
        const wave = q("[data-wave]");
        const dust = q("[data-dust]");
        const flash = q("[data-flash]");
        const flyers = q("[data-flyer]");
        const motes = q("[data-mote]");
        const potWrap = q("[data-pot]");
        const potBody = q("[data-pot-body]");
        const potGlow = q("[data-potglow]");
        const ring = q("[data-ring]");
        const orbit = q("[data-orbit]");
        const settle = q("[data-settle]");
        const drift = q("[data-drift]");
        const burst = q("[data-burst]");
        // tamanho de referência do pote (para posicionar os chips em órbita)
        const P = () => Math.min(H() * 0.82, W() * 0.96);
        const pot = potState.current;
        // só redesenha o 3D quando o estado do pote muda (antes do ato 4 ele fica parado e fora de cena)
        let lastPot = "";
        const drawPot = () => {
          const key = `${pot.open.toFixed(4)}|${pot.fill.toFixed(4)}|${pot.frame.toFixed(4)}|${pot.yaw.toFixed(4)}|${pot.sheen.toFixed(3)}`;
          if (key === lastPot || !potApi.current) return;
          lastPot = key;
          potApi.current.render();
        };

        /* ───── estados iniciais ───── */
        gsap.set(bg, { backgroundColor: C.maroon900 });
        gsap.set(words, { xPercent: -50, yPercent: -50, opacity: 0 });
        gsap.set(captions, { opacity: 1 });
        captions.forEach((c) => gsap.set(c.querySelectorAll("[data-cw]"), { yPercent: 115 }));
        carrots.forEach((el, i) => {
          const c = CARROTS[i];
          gsap.set(el, {
            xPercent: -50,
            yPercent: -50,
            x: () => c.sx * W(),
            y: () => c.sy * H(),
            rotation: c.r - 120,
            rotationY: -70,
            scale: c.s * 0.5,
            opacity: 1,
            transformPerspective: 900,
          });
        });
        gsap.set(shake, { x: 0, y: 0 });
        // as fatias nascem ao longo da linha das cenouras (continuidade do corte)
        slices.forEach((el, i) => {
          gsap.set(el, {
            xPercent: -50,
            yPercent: -50,
            x: () => (i / (SLICES - 1) - 0.5) * Math.min(W() * 0.34, 520),
            y: () => (i / (SLICES - 1) - 0.5) * H() * 0.03,
            scale: 0.45,
            opacity: 0,
            rotationX: 75,
            rotationY: 0,
            transformPerspective: 800,
          });
        });
        gsap.set(flips, { rotationY: 0, transformPerspective: 700 });
        gsap.set(big, { xPercent: -50, yPercent: -50, scale: 0.1, rotation: -60, rotationX: 55, rotationY: -20, opacity: 0, transformPerspective: 900 });
        gsap.set(cracks, { opacity: 0 });
        gsap.set(shards, { x: 0, y: 0, rotation: 0, rotationX: 0, rotationY: 0, scale: 1, opacity: 1 });
        gsap.set(crumbs, { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 0, opacity: 1 });
        gsap.set(wave, { xPercent: -50, yPercent: -50, scale: 0.2, opacity: 0 });
        gsap.set(dust, { xPercent: -50, yPercent: -50, scale: 0.3, opacity: 0 });
        gsap.set(flash, { opacity: 0 });
        gsap.set(potWrap, { xPercent: -50, yPercent: -50, scaleY: 1, opacity: 1 });
        gsap.set(potBody, { y: () => H() * 1.05, rotation: -14, scale: 0.55 });
        gsap.set(potGlow, { xPercent: -50, yPercent: -50, scale: 0.2, opacity: 0 });
        gsap.set(ring, { xPercent: -50, yPercent: -50, scale: 0.5, opacity: 0 });
        gsap.set(drift, { transformPerspective: 1000 });
        gsap.set(burst, { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 0.2, opacity: 0, transformPerspective: 800 });
        Object.assign(pot, POT_OPEN);

        // a camada de fundo inclina e "atrasa" conforme a velocidade da rolagem (sensação de câmera em movimento)
        const tiltX = gsap.quickTo(drift, "rotationX", { duration: 0.7, ease: "power3.out" });
        const lagY = gsap.quickTo(drift, "y", { duration: 0.7, ease: "power3.out" });
        let settleCall: { kill: () => void } | undefined;

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (lite) return;
              const v = gsap.utils.clamp(-3000, 3000, self.getVelocity());
              tiltX(v / 380);
              lagY(-v / 60);
              settleCall?.kill();
              settleCall = gsap.delayedCall(0.12, () => {
                tiltX(0);
                lagY(0);
              });
            },
          },
          onUpdate: () => {
            drawPot();
            drawScene();
          },
        });
        // redesenha o Cenouritos, as metades das cenouras e as partículas (definida mais abaixo)
        let drawScene = () => {};

        /* ───── fundo ───── */
        tl.to(bg, { backgroundColor: C.maroon700, duration: 2.2 }, 1.4)
          .to(bg, { backgroundColor: C.carrot600, duration: 1.4 }, 3.9)
          .to(bg, { backgroundColor: C.carrot500, duration: 0.25 }, 6.45)
          .to(bg, { backgroundColor: C.cream100, duration: 1.1 }, 7.4);

        /* ───── camada de profundidade: chips ao fundo e rente à câmera ───── */
        flyers.forEach((el) => {
          const f = FLYERS[Number(el.getAttribute("data-flyer"))];
          if (f.near) {
            gsap.set(el, {
              xPercent: -50,
              yPercent: -50,
              x: () => f.side * -0.8 * W(),
              y: () => (f.lane - 0.5) * 0.35 * H(),
              rotation: f.rot0,
              rotationX: f.tx * 0.3,
              scale: f.depth,
              opacity: 0,
              transformPerspective: 700,
            });
            tl.set(el, { opacity: 1 }, f.start)
              .to(
                el,
                {
                  x: () => f.side * 0.85 * W(),
                  y: () => (f.lane - 0.5 + f.drift) * 0.35 * H(),
                  rotation: `+=${f.spin}`,
                  rotationX: `+=${f.tx}`,
                  rotationY: `+=${f.ty}`,
                  duration: f.dur,
                  ease: "power1.inOut",
                },
                f.start,
              )
              .set(el, { opacity: 0 }, f.start + f.dur);
          } else {
            // mais perto = mais rápido (parallax); começam espalhados pela tela
            const travel = () => H() * (0.55 + f.depth * 0.95);
            const y0 = () => (f.lane - 0.3) * H() * 0.9;
            gsap.set(el, {
              xPercent: -50,
              yPercent: -50,
              x: () => f.x0 * W() * 1.15,
              y: y0,
              rotation: f.rot0,
              rotationX: f.tx * 0.2,
              rotationY: f.ty * 0.2,
              scale: f.depth,
              opacity: 0,
              transformPerspective: 800,
            });
            tl.to(el, { opacity: 0.35 + f.depth * 0.55, duration: 0.6 }, f.start)
              .to(
                el,
                {
                  x: () => (f.x0 + f.drift) * W() * 1.15,
                  y: () => y0() - travel(),
                  rotation: `+=${f.spin}`,
                  rotationX: `+=${f.tx}`,
                  rotationY: `+=${f.ty}`,
                  duration: f.dur,
                },
                f.start,
              )
              .to(el, { opacity: 0, duration: 0.5 }, 7.0);
          }
        });

        /* ───── migalhas e temperos no ar (atos 1–3) ───── */
        motes.forEach((el) => {
          const i = Number((el as HTMLElement).dataset.i);
          const m = MOTES[i];
          gsap.set(el, { xPercent: -50, yPercent: -50, x: () => m.x * W() * 1.1, y: () => m.y0 * H(), scale: m.depth, rotation: 0, opacity: 0 });
          tl.to(el, { opacity: 0.55 + Math.min(m.depth, 1.4) * 0.3, duration: 0.8 }, 0.2 + (i % 7) * 0.12)
            .to(el, { y: () => (m.y0 - m.rise * 1.6) * H(), rotation: m.rot, duration: 7.2 }, 0.2)
            // balanço lateral suave, diferente para cada partícula
            .to(el, { x: () => (m.x + m.sway) * W() * 1.1, duration: 3.4 + (i % 4) * 0.3, ease: "sine.inOut" }, 0.2)
            .to(el, { x: () => (m.x - m.sway * 0.6) * W() * 1.1, duration: 3.4, ease: "sine.inOut" }, 3.6 + (i % 4) * 0.3)
            .to(el, { opacity: 0, duration: 0.6 }, 6.9 + (i % 5) * 0.06);
        });

        /* ───── tipografia sincronizada com cada ato ───── */
        // CENOURA chega junto com as cenouras e sai com o primeiro chip que passa rente à câmera
        tl.fromTo(words[0], { x: () => W() * 0.2, scale: 1.08 }, { x: () => W() * 0.02, scale: 1, duration: 1.6, ease: "power2.out" }, 0.1)
          .to(words[0], { opacity: 1, duration: 0.5 }, 0.1)
          .to(words[0], { x: () => -W() * 0.04, duration: 0.7, ease: "sine.inOut" }, 1.7)
          .to(words[0], { x: () => -W() * 0.32, opacity: 0, duration: 0.45, ease: "power2.in" }, 2.3);
        // CHIPS aparece com as fatias e "respira" quando elas viram chips
        tl.fromTo(words[1], { x: () => W() * 0.22, scale: 0.92 }, { x: 0, scale: 1, duration: 0.9, ease: "power3.out" }, 3.5)
          .to(words[1], { opacity: 1, duration: 0.4 }, 3.5)
          .to(words[1], { scale: 1.06, duration: 0.6, ease: "sine.inOut" }, 4.35)
          .to(words[1], { x: () => -W() * 0.26, opacity: 0, duration: 0.45, ease: "power2.in" }, 4.82);
        // CROCÂNCIA treme com a rachadura e é empurrada pela explosão
        tl.fromTo(words[2], { scale: 0.82 }, { scale: 1, duration: 0.8, ease: "power3.out" }, 5.4)
          .to(words[2], { opacity: 1, duration: 0.4 }, 5.4)
          .to(words[2], { keyframes: { x: [0, -14, 12, -10, 8, -4, 0] }, duration: 0.35 }, 6.1)
          .to(words[2], { scale: 1.4, opacity: 0, duration: 0.5, ease: "power2.out" }, 6.45);
        // TRINCÔ cresce com o pote e pulsa quando a tampa fecha
        tl.fromTo(words[3], { scale: 1.2 }, { scale: 1, duration: 1.2, ease: "power3.out" }, 7.75)
          .to(words[3], { opacity: 1, duration: 0.6 }, 7.75)
          .to(words[3], { keyframes: { scale: [1, 1.045, 1] }, duration: 0.45, ease: "sine.out" }, 10.65);
        // legendas: palavra por palavra
        captions.forEach((c, i) => {
          const ws = c.querySelectorAll("[data-cw]");
          tl.to(ws, { yPercent: 0, duration: 0.45, ease: "power3.out", stagger: 0.05 }, CAPTION_IN[i]);
          const out = CAPTION_OUT[i];
          if (out !== null) tl.to(ws, { yPercent: -115, duration: 0.3, ease: "power2.in", stagger: 0.03 }, out);
        });

        /* ───── ato 1: cenouras ───── */
        carrots.forEach((el, i) => {
          const c = CARROTS[i];
          tl.to(
            el,
            { x: () => c.x * W(), y: () => c.y * H(), rotation: c.r, rotationY: 0, scale: c.s, duration: 1.4 + i * 0.09, ease: i % 2 ? "power3.out" : "power2.out" },
            0.1 + i * 0.11,
          );
          // deriva lenta e diferente para cada uma (nada de movimento em bloco)
          tl.to(
            el,
            {
              y: () => `-=${H() * (0.03 + 0.012 * i)}`,
              rotation: `+=${(i % 2 ? 1 : -1) * (6 + i * 2)}`,
              rotationY: (i % 2 ? 1 : -1) * (18 + i * 4),
              duration: 0.75 + i * 0.07,
              ease: "sine.inOut",
            },
            1.62 + i * 0.03,
          );
        });

        /* ───── ato 2: fatiar e virar chip ───── */
        // as duas cenouras do fundo saem de cena; as outras três viram alvos do Cenouritos (mais abaixo)
        tl.to(
          carrots.slice(3),
          {
            x: (i: number) => (i ? -1 : 1) * W() * 0.75,
            y: () => -H() * 0.2,
            rotation: (i: number) => (i ? -1 : 1) * 160,
            scale: 0.3,
            opacity: 0,
            duration: 0.7,
            ease: "power2.in",
            stagger: 0.05,
          },
          2.5,
        );
        slices.forEach((el, i) => {
          const a = (i / SLICES) * Math.PI * 2 - Math.PI / 2;
          tl.to(el, { opacity: 1, duration: 0.15 }, 3.5 + i * 0.025);
          tl.to(
            el,
            {
              x: () => Math.cos(a) * Math.min(W() * 0.36, M() * 0.62),
              y: () => Math.sin(a) * H() * 0.25 - H() * 0.04,
              scale: 0.85 + rand() * 0.3,
              rotationX: (rand() - 0.5) * 36,
              rotationY: (rand() - 0.5) * 30,
              rotation: rand() * 40 - 20,
              duration: 0.8 + rand() * 0.35,
              ease: i % 3 ? "expo.out" : "back.out(1.4)",
            },
            3.52 + i * 0.03,
          );
          // flutuação individual enquanto viram chips
          tl.to(el, { y: `+=${(rand() - 0.5) * 26}`, rotation: `+=${12 + rand() * 30}`, duration: 0.6 + rand() * 0.4, ease: "sine.inOut" }, 4.3 + rand() * 0.15);
        });
        flips.forEach((el, i) => {
          tl.to(el, { rotationY: 180, duration: 0.55 + (i % 3) * 0.06, ease: "power2.inOut" }, 4.3 + i * 0.045);
        });

        /* ───── ato 3: a explosão de crocância ───── */
        // os chips giram em espiral até o centro (não em linha reta)
        slices.forEach((el, i) => {
          const a = (i / SLICES) * Math.PI * 2 - Math.PI / 2 + 1.15;
          const t = 5.02 + i * 0.022;
          tl.to(el, { x: () => Math.cos(a) * Math.min(W() * 0.2, M() * 0.34), y: () => Math.sin(a) * H() * 0.13, rotation: "+=90", scale: 0.6, duration: 0.32, ease: "sine.in" }, t)
            .to(el, { x: 0, y: 0, rotation: "+=110", scale: 0.2, opacity: 0, duration: 0.32, ease: "power2.in" }, t + 0.32);
        });
        tl.to(big, { scale: 1, rotation: -4, rotationX: 14, rotationY: 8, opacity: 1, duration: 0.95, ease: "power3.out" }, 5.42)
          .to(big, { rotationY: -6, rotationX: 8, duration: 0.6, ease: "sine.inOut" }, 6.0);
        tl.to(cracks, { opacity: 1, duration: 0.15 }, 6.1);
        tl.to(big, { keyframes: { x: [0, -9, 8, -7, 6, -3, 0], rotation: [-4, -7, -1, -6, -2, -4] }, duration: 0.35 }, 6.1);
        tl.to(cracks, { opacity: 0, duration: 0.05 }, 6.45);
        shards.forEach((el, i) => {
          const s = SHARDS[i];
          tl.to(
            el,
            s.toCamera
              ? { x: () => s.dx * W() * 0.25, y: () => s.dy * H() * 0.25, rotation: rand() * 160 - 80, rotationX: rand() * 120 - 60, scale: 3.6, opacity: 0, duration: 0.7, ease: "power2.in" }
              : {
                  x: () => s.dx * W() * (0.45 + rand() * 0.2),
                  y: () => s.dy * H() * (0.45 + rand() * 0.2),
                  rotation: rand() * 240 - 120,
                  rotationX: rand() * 160 - 80,
                  rotationY: rand() * 160 - 80,
                  scale: 1.15 + rand() * 0.25,
                  duration: 1.0 + rand() * 0.25,
                  ease: "power3.out",
                },
            6.45,
          );
        });
        crumbs.forEach((el) => {
          const i = Number((el as HTMLElement).dataset.i);
          const c = CRUMBS[i];
          tl.to(
            el,
            {
              x: () => Math.cos(c.a) * c.dist * Math.max(W(), H()) * (c.near ? 0.35 : 0.6),
              y: () => Math.sin(c.a) * c.dist * H() * (c.near ? 0.35 : 0.6),
              scale: c.z,
              rotation: c.rot,
              opacity: c.near ? 0 : 1,
              duration: c.dur,
              ease: "power3.out",
            },
            6.45 + (i % 7) * 0.012,
          );
        });
        burst.forEach((el) => {
          const i = Number((el as HTMLElement).dataset.i);
          const b = BURST[i];
          tl.set(el, { opacity: 1 }, 6.45)
            .to(
              el,
              {
                x: () => Math.cos(b.a) * b.dist * Math.max(W(), H()) * 0.75,
                y: () => Math.sin(b.a) * b.dist * H() * 0.75,
                scale: b.z,
                rotation: b.rot,
                rotationX: b.rx,
                rotationY: b.ry,
                duration: 1.05,
                ease: "power3.out",
              },
              6.45,
            )
            .to(el, { y: () => `+=${H() * 0.8}`, rotation: `+=${b.rot * 0.4}`, opacity: 0, duration: 0.9, ease: "power2.in" }, 7.4 + i * 0.03);
        });
        tl.set(wave, { opacity: 0.9, scale: 0.2 }, 6.44)
          .to(wave, { scale: 6, opacity: 0, duration: 0.8, ease: "power2.out" }, 6.45)
          .to(dust, { scale: 2.6, opacity: 0.75, duration: 0.25, ease: "power2.out" }, 6.45)
          .to(dust, { scale: 3.4, opacity: 0, duration: 0.9, ease: "sine.out" }, 6.7)
          .to(flash, { opacity: 0.75, duration: 0.06 }, 6.45)
          .to(flash, { opacity: 0, duration: 0.5 }, 6.52);

        /* ───── ato 4: a embalagem entra com impacto ───── */
        tl.to(shards, { y: () => `+=${H()}`, rotation: "+=90", opacity: 0, duration: 1, ease: "power2.in", stagger: 0.03 }, 7.4);
        tl.to(crumbs, { y: () => `+=${H() * 0.7}`, opacity: 0, duration: 0.9, ease: "power2.in", stagger: { each: 0.004, from: "random" } }, 7.4);
        // luz quente atrás do pote, depois o pote sobe com um pequeno passo além e assenta
        tl.to(potGlow, { scale: 1.25, opacity: 0.9, duration: 0.8, ease: "power2.out" }, 7.7)
          .to(potGlow, { scale: 1.05, opacity: 0.55, duration: 1.2, ease: "sine.inOut" }, 8.5)
          .to(potBody, { y: () => -H() * 0.035, rotation: 3, scale: 1.05, duration: 0.75, ease: "power3.out" }, 7.72)
          .to(potBody, { y: 0, rotation: 0, scale: 1, duration: 0.5, ease: "sine.inOut" }, 8.47)
          .to(pot, { yaw: 0.15, duration: 3.2, ease: "sine.inOut" }, 7.75)
          .to(pot, { fill: 1, duration: 1.6 }, 8.5)
          .to(pot, { frame: 0, duration: 0.9, ease: "power2.inOut" }, 10.0)
          .to(pot, { open: 0, duration: 0.55, ease: "power2.in" }, 10.1)
          .to(pot, { keyframes: { open: [0, 0.035, 0] }, duration: 0.25 }, 10.65)
          .to(potWrap, { scaleY: 0.975, duration: 0.07 }, 10.65)
          .to(potWrap, { scaleY: 1, duration: 0.3, ease: "back.out(3)" }, 10.72)
          .set(ring, { opacity: 0.55, scale: 0.55 }, 10.65)
          .to(ring, { scale: 1.6, opacity: 0, duration: 0.7, ease: "power2.out" }, 10.66)
          .fromTo(pot, { sheen: -1.6 }, { sheen: 1.6, duration: 0.7, ease: "power1.inOut", immediateRender: false }, 11.0)
          .to(potBody, { scale: 1.045, y: () => -H() * 0.012, duration: 1.6, ease: "sine.inOut" }, 10.9)
          .to(pot, { yaw: -0.08, duration: 1.6, ease: "sine.inOut" }, 10.9)
          .to({}, { duration: 0.5 }, 12.2);

        orbit.forEach((el) => {
          const i = Number((el as HTMLElement).dataset.i);
          const o = ORBIT[i];
          const from = { x: o.x * 2.6, y: o.y * 2.6 + 0.2 };
          gsap.set(el, {
            xPercent: -50,
            yPercent: -50,
            x: () => from.x * P(),
            y: () => from.y * P(),
            scale: o.back ? 1.6 : 3.2,
            rotation: o.rot - 140,
            rotationX: 70,
            rotationY: -50,
            opacity: 0,
            transformPerspective: 800,
          });
          const t = 10.62 + i * 0.05;
          tl.to(el, { opacity: 1, duration: 0.12 }, t)
            .to(
              el,
              {
                x: () => o.x * P() * (W() < 640 ? 0.74 : 1),
                y: () => o.y * P(),
                scale: o.z,
                rotation: o.rot,
                rotationX: o.back ? 10 : -8,
                rotationY: o.back ? -12 : 14,
                duration: 0.75,
                ease: "power3.out",
              },
              t,
            )
            .to(
              el,
              {
                y: () => `-=${P() * (0.02 + 0.012 * i)}`,
                rotation: `+=${(i % 2 ? 1 : -1) * (8 + 2 * i)}`,
                rotationY: `+=${(i % 2 ? -1 : 1) * 10}`,
                duration: 1.3,
                ease: "sine.inOut",
              },
              t + 0.75,
            );
        });

        settle.forEach((el) => {
          const i = Number((el as HTMLElement).dataset.i);
          const m = SETTLE[i];
          gsap.set(el, { xPercent: -50, yPercent: -50, x: () => m.x * W(), y: () => -H() * 0.62, scale: m.depth, rotation: 0, opacity: 0 });
          tl.to(el, { opacity: 0.85, duration: 0.2 }, 10.75 + m.delay)
            .to(el, { y: () => H() * (0.1 + m.depth * 0.25), rotation: m.rot, duration: 1.6, ease: "sine.in" }, 10.75 + m.delay)
            .to(el, { opacity: 0, duration: 0.3 }, 12 + m.delay * 0.3);
        });

        /* ───── Cenouritos: entrada, três cortes (o terceiro com um mortal) e saída ───── */
        // abre espaço na linha do tempo para a cena (tudo que começa a partir de MASCOT_AT anda MASCOT_GAP)
        tl.getChildren(false, true, true).forEach((child) => {
          if (child.startTime() >= MASCOT_AT - 1e-6) child.startTime(child.startTime() + MASCOT_GAP);
        });

        // pose animada pela GSAP; o esqueleto transforma em braços, pernas e katana a cada quadro
        const S: Pose = { ...STANCE, wx: -0.62, wy: -0.8, rot: -25, tuck: 1, hx: 930, hy: 600, k: -100, idle: 0, vis: 0 };
        const renderRig = createRigRenderer(rigSvg);
        const clock = () => performance.now() / 1000;
        const stance = (omit: (keyof Pose)[] = []): Partial<Pose> => {
          const p: Partial<Pose> = {
            crouch: STANCE.crouch,
            lean: 0,
            px: 0,
            tuck: 0,
            sqx: 1,
            sqy: 1,
            lfx: STANCE.lfx,
            lfy: 0,
            rfx: STANCE.rfx,
            rfy: 0,
            lfr: 0,
            rfr: 0,
            hx: STANCE.hx,
            hy: STANCE.hy,
            k: STANCE.k,
            kl: 1,
            lhx: STANCE.lhx,
            lhy: STANCE.lhy,
            squint: 0,
            idle: 1,
          };
          omit.forEach((key) => delete p[key]);
          return p;
        };
        // sons só quando o visitante ligou o "Som" e está rolando para frente
        const sound = (kind: Sfx) => () => {
          const st = tl.scrollTrigger;
          if (st && st.direction === 1 && Math.abs(st.getVelocity()) < 6000) playSfx(kind);
        };

        // posições no chão (fração do menor lado da tela) e salto do mortal
        const X0 = STANCE.wx;
        const X1 = X0 + 0.03; // depois do passo do 2º corte
        const X2 = 0.12; // onde ele aterrissa depois do mortal
        const JH = 0.22;
        const HIT3 = 0.8; // momento do salto (0–1) em que a lâmina atravessa a 3ª cenoura
        // tempos (unidades da linha do tempo)
        const T_IN = 2.9;
        const T_LAND = 3.12;
        const C1 = 3.45;
        const C2 = 3.98;
        const C3 = 4.48;
        const TL = C3 + 0.16; // impulso do salto
        const D = 0.42; // duração do salto
        const TL3 = TL + D; // pouso
        const T_OUT = 6.56;
        const TI = [C1 + 0.215, C2 + 0.195, TL + HIT3 * D]; // instante de cada corte

        // poses-chave dos golpes
        const A1: Partial<Pose> = { crouch: 0.4, lean: -12, px: -25, lfx: -48, rfx: 42, hx: 900, hy: 470, k: -150, lhx: 170, lhy: 720, squint: 0.5, idle: 0 };
        const I1: Partial<Pose> = { crouch: 0.3, lean: 10, px: 25, hx: 1060, hy: 860, k: 22, lhx: 215, lhy: 760, squint: 0.85 };
        const F1: Partial<Pose> = { crouch: 0.36, lean: 16, px: 36, hx: 1010, hy: 985, k: 62, lhx: 190, lhy: 720, squint: 0.6 };
        const A2: Partial<Pose> = { px: -60, lean: -8, crouch: 0.42, lfx: -90, rfx: 25, hx: 540, hy: 1000, k: 6, kl: -0.9, lhx: 140, lhy: 650, squint: 0.5, idle: 0 };
        const I2: Partial<Pose> = { px: 70, lean: 8, crouch: 0.34, lfx: -45, rfx: 115, hx: 1090, hy: 990, k: -2, kl: 0.85, lhx: 300, lhy: 720, squint: 0.85 };
        const F2: Partial<Pose> = { px: 85, lean: 12, hx: 1000, hy: 950, k: -12, kl: 0.3, lhx: 260, lhy: 760, squint: 0.6 };
        const A3: Partial<Pose> = { crouch: 1, lean: 16, px: 10, lfx: -45, rfx: 45, hx: 700, hy: 1060, k: 150, kl: 1, lhx: 230, lhy: 1010, squint: 0.7, sqx: 1.07, sqy: 0.92, idle: 0 };
        const FLIP: Partial<Pose> = { hx: 1040, hy: 860, k: 0, lhx: 400, lhy: 690, squint: 0.9 };

        // pose exata no instante de cada corte: a cenoura é posicionada onde a lâmina passa
        const hitPose: Pose[] = [
          { ...STANCE, ...A1, ...I1 } as Pose,
          { ...STANCE, ...A2, ...I2 } as Pose,
          { ...STANCE, ...A3, ...FLIP, wx: X1 + (X2 - X1) * HIT3, jp: HIT3, jh: JH, rot: 360 * (1 - 2 * (1 - HIT3) ** 2), tuck: 1, crouch: 0, lean: 0, px: 0, sqx: 1, sqy: 1, idle: 0 } as Pose,
        ];
        const norm = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;
        const PHI = hitPose.map((p) => norm(bladeOnStage(p, 0.5, 1).angle)); // ângulo de cada corte
        const THETA = [PHI[0], PHI[1], PHI[2] * 0.6]; // inclinação de cada cenoura-alvo
        const FRAC = [0.62, 0.66, 0.6]; // ponto da lâmina que atravessa a cenoura
        const hit = (k: number) => bladeOnStage(hitPose[k], FRAC[k], M());
        let hitM = -1;
        let HITS = [hit(0), hit(1), hit(2)];
        const hits = () => {
          if (M() !== hitM) {
            hitM = M();
            HITS = [hit(0), hit(1), hit(2)];
          }
          return HITS;
        };
        // centro da cenoura para que o ponto de corte (na raiz) fique exatamente no caminho da lâmina
        const carrotAt = (k: number) => {
          const P = hit(k);
          const el = carrots[k] as HTMLElement;
          const cx = CARROTS[k].flip ? 1 - CUT_X : CUT_X;
          const ox = (cx - 0.5) * el.offsetWidth * CUT_SCALE;
          const oy = (CUT_Y - 0.5) * el.offsetHeight * CUT_SCALE;
          const r = (THETA[k] * Math.PI) / 180;
          return { x: P.x - (ox * Math.cos(r) - oy * Math.sin(r)), y: P.y - (ox * Math.sin(r) + oy * Math.cos(r)) };
        };

        // metades: recorte ao longo da linha do golpe (no referencial da cenoura)
        const halfEls = halves.map((el) => {
          const [ks, part] = (el as HTMLElement).dataset.half!.split("-");
          const k = Number(ks);
          const cx = CARROTS[k].flip ? 1 - CUT_X : CUT_X;
          const a = ((PHI[k] - THETA[k]) * Math.PI) / 180;
          const ratio = 660 / 778;
          const yl = ((CUT_Y + Math.tan(a) * (0 - cx) * ratio) * 100).toFixed(2);
          const yr = ((CUT_Y + Math.tan(a) * (1 - cx) * ratio) * 100).toFixed(2);
          const h = el as HTMLElement;
          h.style.clipPath = part === "top" ? `polygon(0% 0%, 100% 0%, 100% ${yr}%, 0% ${yl}%)` : `polygon(0% ${yl}%, 100% ${yr}%, 100% 100%, 0% 100%)`;
          h.style.transformOrigin = `${cx * 100}% ${CUT_Y * 100}%`;
          return { el: h, k, top: part === "top" };
        });
        const sparkEls = sparks.map((el) => {
          const [k, j] = (el as HTMLElement).dataset.spark!.split("-").map(Number);
          return { el: el as HTMLElement, k, d: SPARKS[k][j] };
        });

        /* cenouras-alvo: a 1ª vai direto para a frente dele; a 2ª e a 3ª esperam no alto */
        const WAIT = [
          { x: 0, y: 0, r: 0 },
          { x: 0.34, y: -0.28, r: 28 },
          { x: 0.06, y: -0.34, r: -24 },
        ];
        const waitX = (k: number) => () => Math.min(WAIT[k].x * M(), W() / 2 - M() * 0.15);
        tl.to(carrots[0], { x: () => carrotAt(0).x, y: () => carrotAt(0).y, rotation: THETA[0], rotationY: 0, scale: CUT_SCALE, duration: 0.8, ease: "power3.inOut" }, 2.55)
          .to(carrots[0], { y: () => carrotAt(0).y - M() * 0.018, rotation: THETA[0] + 5, duration: 0.15, ease: "sine.inOut" }, 3.36)
          .to(carrots[0], { y: () => carrotAt(0).y, rotation: THETA[0], duration: 0.14, ease: "sine.inOut" }, 3.51);
        [1, 2].forEach((k) => {
          tl.to(carrots[k], { x: waitX(k), y: () => WAIT[k].y * M(), rotation: WAIT[k].r, rotationY: 0, scale: 0.5, duration: 0.8, ease: "power3.inOut" }, 2.55 + k * 0.05)
            // balanço enquanto espera (termina antes de cada uma ser chamada para o corte)
            .to(carrots[k], { y: () => (WAIT[k].y - 0.025) * M(), rotation: WAIT[k].r + (k === 1 ? -6 : 6), duration: k === 1 ? 0.19 : 0.44, ease: "sine.inOut", yoyo: true, repeat: 1 }, 3.4);
        });
        // a 2ª desce até a frente dele para o corte horizontal
        tl.to(carrots[1], { x: () => carrotAt(1).x, y: () => carrotAt(1).y, rotation: THETA[1], scale: CUT_SCALE, duration: 0.2, ease: "back.out(1.3)" }, 3.8);
        // a 3ª é lançada para o alto, girando, e para no ponto em que ele corta no meio do mortal
        tl.to(carrots[2], { y: () => (WAIT[2].y + 0.05) * M(), duration: 0.08, ease: "sine.out" }, 4.3)
          .to(carrots[2], { x: () => carrotAt(2).x, y: () => carrotAt(2).y, rotation: THETA[2] - 360, scale: CUT_SCALE, duration: 0.52, ease: "power2.out" }, 4.38);

        /* brilho do corte, tremida e sons no impacto */
        cuts.forEach((el, k) => {
          tl.set(el, { xPercent: -50, yPercent: -50, x: () => hit(k).x, y: () => hit(k).y, z: 65, rotation: PHI[k] - 90, scaleY: 0, opacity: 0 }, 0);
        });
        const impactFx = (k: number) => {
          tl.call(sound("slash"), undefined, TI[k])
            .call(sound("chop"), undefined, TI[k] + 0.012)
            .set(cuts[k], { opacity: 1 }, TI[k])
            .fromTo(cuts[k], { scaleY: 0.1, scaleX: 1 }, { scaleY: 1.3, duration: 0.03, ease: "power2.out", immediateRender: false }, TI[k])
            .to(cuts[k], { opacity: 0, scaleX: 0.2, duration: 0.14, ease: "power1.out" }, TI[k] + 0.035)
            .to(shake, { keyframes: { x: [0, -8, 7, -4, 2, 0], y: [0, 5, -4, 2, -1, 0] }, duration: 0.09, ease: "none" }, TI[k]);
        };

        /* entrada: cai do alto com a katana erguida, amassa no pouso e assume a guarda */
        tl.set(S, { vis: 1 }, T_IN)
          .to(S, { wx: X0, rot: 0, duration: 0.22, ease: "power1.out" }, T_IN)
          .to(S, { wy: GROUND, duration: 0.22, ease: "power2.in" }, T_IN)
          .to(S, { tuck: 0, duration: 0.08, ease: "power1.in" }, T_IN + 0.14)
          .call(sound("land"), undefined, T_LAND)
          .to(S, { crouch: 0.75, sqx: 1.14, sqy: 0.84, hx: 1000, hy: 860, k: 30, lhx: 250, lhy: 960, squint: 0.6, duration: 0.04, ease: "power2.out" }, T_LAND)
          .to(S, { ...stance(), duration: 0.24, ease: "back.out(1.5)" }, T_LAND + 0.05);

        /* 1º corte: diagonal. Antecipação (agacha, inclina para trás, katana atrás da cabeça) → golpe → continuação */
        tl.to(S, { ...A1, duration: 0.17, ease: "power2.out" }, C1)
          .call(sound("whoosh"), undefined, C1 + 0.15)
          .to(S, { ...I1, duration: 0.045, ease: "power3.in" }, C1 + 0.17)
          .fromTo(S, { trail: 0, trSpan: 0, trC: 0, trDir: 1 }, { trail: 1, trSpan: 150, duration: 0.045, ease: "power2.in", immediateRender: false }, C1 + 0.17)
          // pausa de impacto (hit-stop) e continuação do movimento
          .to(S, { ...F1, duration: 0.11, ease: "power2.out" }, TI[0] + 0.02)
          .to(S, { trail: 0, trSpan: 50, duration: 0.1, ease: "power1.out" }, TI[0] + 0.02)
          .to(S, { ...stance(), duration: 0.17, ease: "back.out(1.4)" }, TI[0] + 0.14);
        impactFx(0);

        /* 2º corte: horizontal. Peso para trás (pé recua) → passo à frente com transferência de peso → lâmina varre de trás para a frente */
        tl.to(S, { ...A2, duration: 0.15, ease: "power2.inOut" }, C2)
          .call(sound("whoosh"), undefined, C2 + 0.13)
          .to(S, { ...I2, duration: 0.045, ease: "power3.in" }, C2 + 0.15)
          .to(S, { keyframes: { rfy: [0, -45, 0] }, duration: 0.045, ease: "none" }, C2 + 0.15)
          .fromTo(S, { tr2: 0, tr2a: 0 }, { tr2: 0.86, tr2a: 1, duration: 0.045, ease: "power3.in", immediateRender: false }, C2 + 0.15)
          .to(S, { ...F2, duration: 0.12, ease: "power2.out" }, TI[1] + 0.02)
          .to(S, { tr2: 1.1, tr2a: 0, duration: 0.12, ease: "power1.out" }, TI[1] + 0.02)
          // recupera dando um passo (o pé de trás alcança o da frente)
          .to(S, { ...stance(["lfy"]), wx: X1, duration: 0.18, ease: "power2.inOut" }, TI[1] + 0.15)
          .to(S, { keyframes: { lfy: [0, -40, 0] }, duration: 0.18, ease: "none" }, TI[1] + 0.15);
        impactFx(1);

        /* 3º corte: agacha, salta, mortal de 360° (katana estendida varre o ar) e corta a cenoura no meio do giro */
        tl.to(S, { ...A3, duration: 0.16, ease: "power2.out" }, C3)
          .call(sound("jump"), undefined, TL)
          .to(S, { sqx: 0.9, sqy: 1.12, crouch: 0, lean: 0, px: 0, duration: 0.05, ease: "power2.out" }, TL)
          .to(S, { sqx: 1, sqy: 1, duration: 0.1, ease: "sine.out" }, TL + 0.05)
          .to(S, { tuck: 1, duration: 0.08, ease: "power2.out" }, TL + 0.03)
          .to(S, { ...FLIP, duration: 0.08, ease: "power2.out" }, TL)
          .set(S, { jh: JH }, TL)
          .fromTo(S, { jp: 0 }, { jp: 1, duration: D, ease: "none", immediateRender: false }, TL)
          .to(S, { wx: X2, duration: D, ease: "none" }, TL)
          .fromTo(S, { rot: 0 }, { rot: 360, duration: D, ease: "power1.inOut", immediateRender: false }, TL)
          .set(S, { trC: 1 }, TI[2] - 0.1)
          .call(sound("whoosh"), undefined, TI[2] - 0.08)
          .fromTo(S, { trail: 0, trSpan: 0 }, { trail: 1, trSpan: 170, duration: 0.1, ease: "power2.in", immediateRender: false }, TI[2] - 0.1)
          .to(S, { trail: 0, trSpan: 30, duration: 0.1, ease: "power1.out" }, TI[2] + 0.02)
          .to(S, { tuck: 0, duration: 0.06, ease: "power2.in" }, TL3 - 0.06)
          .set(S, { rot: 0, jp: 0, jh: 0, trC: 0 }, TL3)
          .call(sound("land"), undefined, TL3)
          // pouso: joelhos dobram, corpo amassa e volta com um quique
          .to(S, { crouch: 0.85, sqx: 1.13, sqy: 0.85, hx: 1060, hy: 980, k: 40, lhx: 220, lhy: 860, squint: 0.6, duration: 0.05, ease: "power2.out" }, TL3)
          .to(S, { ...stance(), duration: 0.22, ease: "back.out(1.6)" }, TL3 + 0.07)
          // floreio: gira a katana na mão
          .to(S, { k: STANCE.k + 360, duration: 0.12, ease: "power2.inOut" }, TL3 + 0.3)
          .set(S, { k: STANCE.k }, TL3 + 0.42);
        impactFx(2);

        /* dever cumprido: crava a katana no chão, bate uma mão na outra e abre o sorriso */
        const PLANT_X = 960;
        const PLANT_Y = 648; // cabo (espaço do boneco), com a lâmina inclinada a 70° e a ponta enterrada
        const PLANT_HY = PLANT_Y - STANCE.crouch * 120; // mesma posição, nas coordenadas do tronco
        tl.to(S, { hx: 930, hy: 420, k: 70, lean: -4, crouch: 0.12, px: 0, idle: 0, duration: 0.12, ease: "power2.inOut" }, 5.5)
          .to(S, { hx: PLANT_X, hy: PLANT_HY, lean: 0, crouch: STANCE.crouch, duration: 0.04, ease: "power4.in" }, 5.62)
          .call(sound("land"), undefined, 5.66)
          .to(shake, { keyframes: { x: [0, -4, 3, -2, 0], y: [0, 4, -2, 1, 0] }, duration: 0.06, ease: "none" }, 5.66)
          // solta o cabo: a katana fica cravada, balançando em torno da ponta
          .set(S, { kfree: 1, kx: PLANT_X, ky: PLANT_Y, ka: 70, kw: 0 }, 5.7)
          .to(S, { keyframes: { kw: [0, 4, -3, 2, -1, 0] }, duration: 0.3, ease: "none" }, 5.7)
          // junta as mãos abertas na frente do corpo
          .to(S, { hx: 660, hy: 960, lhx: 520, lhy: 975, open: 1, idle: 1, duration: 0.12, ease: "power2.out" }, 5.72)
          // bate uma na outra (esfrega uma na outra, como quem tira o pó)
          .to(S, { keyframes: { hx: [660, 540, 670, 545, 640], hy: [960, 972, 956, 972, 962], lhx: [520, 640, 515, 630, 535] }, duration: 0.22, ease: "none" }, 5.86)
          .call(sound("clap"), undefined, 5.9)
          .call(sound("clap"), undefined, 5.97)
          .call(sound("clap"), undefined, 6.04)
          // sorriso de dever cumprido, com um pulinho
          .to(S, { serious: 0, squint: 0, duration: 0.1, ease: "power2.out" }, 6.06)
          .to(S, { keyframes: { sqy: [1, 0.93, 1.06, 1], sqx: [1, 1.05, 0.97, 1] }, duration: 0.16, ease: "none" }, 6.06)
          // mãos na cintura
          .to(S, { lhx: STANCE.lhx, lhy: STANCE.lhy, hx: 800, hy: 930, open: 0, duration: 0.14, ease: "power2.out" }, 6.14)
          // pega a katana de volta e puxa do chão
          .to(S, { hx: PLANT_X, hy: PLANT_HY, lean: 0, crouch: STANCE.crouch, px: 0, idle: 0, duration: 0.1, ease: "power2.inOut" }, 6.4)
          .set(S, { kfree: 0, k: 70 }, 6.5)
          .to(S, { hx: 950, hy: 470, k: STANCE.k, duration: 0.08, ease: "power2.out" }, 6.5);

        /* saída: pula para fora de cena */
        tl.to(S, { crouch: 0.55, sqx: 1.06, sqy: 0.93, idle: 0, duration: 0.06, ease: "power2.out" }, T_OUT)
          .call(sound("jump"), undefined, T_OUT + 0.06)
          .to(S, { crouch: 0, sqx: 0.92, sqy: 1.1, tuck: 1, duration: 0.06, ease: "power2.out" }, T_OUT + 0.06)
          .to(S, { wx: 0.75, rot: 28, duration: 0.24, ease: "power1.in" }, T_OUT + 0.06)
          .to(S, { wy: -0.85, duration: 0.24, ease: "power2.out" }, T_OUT + 0.06)
          .set(S, { vis: 0 }, T_OUT + 0.3);

        /* desenho a cada atualização: esqueleto, metades com física (gravidade) e partículas */
        let raf = 0;
        const loop = () => {
          raf = 0;
          if (S.vis <= 0.001) return;
          renderRig(S, clock(), M(), mascot);
          raf = requestAnimationFrame(loop);
        };
        drawScene = () => {
          const t = tl.time();
          const m = M();
          const P = hits();
          renderRig(S, clock(), m, mascot);
          // enquanto ele está em cena, respira e pisca mesmo com a rolagem parada
          if (S.vis > 0.001 && !raf) raf = requestAnimationFrame(loop);
          for (let k = 0; k < CUTS; k++) (wholes[k] as HTMLElement).style.visibility = t < TI[k] ? "visible" : "hidden";
          halfEls.forEach(({ el, k, top }) => {
            const tau = t - TI[k];
            if (tau < 0 || tau > 0.9) {
              el.style.visibility = "hidden";
              return;
            }
            const h = HALVES[k][top ? 0 : 1];
            const phi = (PHI[k] * Math.PI) / 180;
            const vx = (Math.cos(phi) * h.along + Math.sin(phi) * h.up) * m;
            const vy = (Math.sin(phi) * h.along - Math.cos(phi) * h.up) * m;
            const dx = vx * tau;
            const dy = vy * tau + 0.5 * GRAVITY * m * tau * tau;
            // do mundo para o referencial da cenoura (girada THETA e escalada CUT_SCALE)
            const th = (-THETA[k] * Math.PI) / 180;
            const lx = (dx * Math.cos(th) - dy * Math.sin(th)) / CUT_SCALE;
            const ly = (dx * Math.sin(th) + dy * Math.cos(th)) / CUT_SCALE;
            el.style.visibility = "visible";
            el.style.transform = `translate(${lx.toFixed(1)}px, ${ly.toFixed(1)}px) rotate(${(h.spin * tau).toFixed(1)}deg)`;
            el.style.opacity = tau > 0.55 ? Math.max(0, 1 - (tau - 0.55) / 0.3).toFixed(3) : "1";
          });
          sparkEls.forEach(({ el, k, d }) => {
            const tau = t - TI[k];
            if (tau < 0 || tau > d.life) {
              el.style.visibility = "hidden";
              return;
            }
            const phi = (PHI[k] * Math.PI) / 180;
            // os pedaços saem no sentido em que a lâmina se move (no 2º corte, para a frente)
            const dir = (k === 1 ? phi : phi + Math.PI / 2) + d.spread;
            const x = P[k].x + Math.cos(dir) * d.speed * m * tau;
            const y = P[k].y + (Math.sin(dir) * d.speed - d.lift) * m * tau + 0.5 * GRAVITY * m * tau * tau;
            const life = tau / d.life;
            el.style.visibility = "visible";
            el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 70px) rotate(${(d.spin * tau).toFixed(0)}deg) scale(${(1 - life * 0.5).toFixed(3)})`;
            el.style.opacity = (1 - life * life).toFixed(3);
          });
        };
        drawScene();

        return () => cancelAnimationFrame(raf);
      }, root);

      ScrollTrigger.refresh();
    })();

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [animated, lite]);

  const orbitChip = (o: (typeof ORBIT)[number], i: number) =>
    lite && (i === 4 || i === 5 || i === 6) ? null : (
      <div
        key={`or${i}`}
        data-orbit
        data-i={i}
        className="pointer-events-none absolute left-1/2 top-[46%] w-[min(13vmin,120px)]"
        style={{
          opacity: lite && o.back ? 0.8 : 0,
          filter: fx(o.back ? `blur(${((1 - o.z) * 4).toFixed(1)}px) brightness(${(0.6 + o.z * 0.5).toFixed(2)})` : o.z > 1.5 ? "blur(2px)" : undefined),
        }}
      >
        <div style={{ transform: `scaleX(${i % 2 ? -1 : 1})` }}>
          <Chip kind={o.kind} shadow={false} className={`w-full ${o.back || lite ? "" : "drop-shadow-[0_18px_22px_rgba(53,12,5,0.35)]"}`} />
        </div>
      </div>
    );

  const word = (dark: boolean): CSSProperties => ({
    WebkitTextStroke: dark ? "2px rgba(248,238,221,0.22)" : "2px rgba(53,12,5,0.14)",
  });

  return (
    <section
      ref={root}
      aria-labelledby="sequencia-titulo"
      className={animated ? "relative h-[655vh] sm:h-[730vh]" : "relative"}
    >
      <h2 id="sequencia-titulo" className="sr-only">
        Da cenoura ao pote: como nasce a TRINCÔ
      </h2>

      <div
        data-stage
        className={`${animated ? "sticky top-0 h-dvh" : "min-h-[90svh] py-24"} overflow-hidden`}
        style={{ perspective: "1200px" }}
      >
        <div data-bg className="absolute inset-0" style={{ backgroundColor: animated ? C.maroon900 : C.cream100 }} />
        <div aria-hidden="true" className="speckle absolute left-1/2 top-1/2 size-[110vmin] -translate-x-1/2 -translate-y-1/2 opacity-30" />
        <div data-flash aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle,#ffd08a,#ff8a33_45%,transparent_75%)] opacity-0" />

        {/* palavras gigantes ao fundo */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {ACTS.map((a, i) => (
            <span
              key={a.word}
              data-word
              className={`absolute left-1/2 top-1/2 whitespace-nowrap font-display text-[clamp(7rem,30vw,30rem)] font-black uppercase leading-[1.1] text-transparent ${
                !animated && i < 3 ? "hidden" : ""
              }`}
              style={{
                ...word(a.dark),
                opacity: animated ? 0 : 1,
                transform: animated ? undefined : "translate(-50%,-50%)",
              }}
            >
              {a.word}
            </span>
          ))}
        </div>

        {/* cena */}
        <div data-shake aria-hidden="true" className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
          {animated && (
            <>
              {/* chips ao fundo, em vários planos (parallax), e partículas: inclinam com a velocidade da rolagem */}
              <div data-drift className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
              {FLYERS.map((f, i) =>
                f.near || (lite && f.lite) ? null : (
                  <div
                    key={`fl${i}`}
                    data-flyer={i}
                    className={`absolute left-1/2 top-1/2 ${wc}`}
                    style={{
                      width: `${f.size.toFixed(1)}vmin`,
                      opacity: 0,
                      filter: fx(`blur(${f.depth < 0.45 ? 2.2 : f.depth < 0.7 ? 1 : 0}px) brightness(${(0.62 + f.depth * 0.38).toFixed(2)})`),
                    }}
                  >
                    <div style={{ transform: `scaleX(${(f.flip ? -1 : 1) * f.stretch})` }}>
                      <Chip kind={f.kind} shadow={false} className={`w-full ${lite ? "" : "drop-shadow-[0_10px_14px_rgba(20,4,0,0.4)]"}`} />
                    </div>
                  </div>
                ),
              )}

              {/* migalhas e temperos no ar */}
              {MOTES.map((m, i) =>
                lite && i % 3 !== 0 ? null : (
                <span
                  key={`mo${i}`}
                  data-mote
                  data-i={i}
                  className={`absolute left-1/2 top-1/2 ${wc}`}
                  style={{
                    width: `${m.size}vmin`,
                    height: `${m.kind === "oregano" ? m.size * 0.55 : m.size}vmin`,
                    clipPath: m.kind === "crumb" ? m.shape : undefined,
                    borderRadius: m.kind === "crumb" ? undefined : m.kind === "oregano" ? "40% 60% 45% 55%" : "50%",
                    background: particleBackground(m.kind, m.bx, m.by),
                    filter: fx(m.blur ? `blur(${m.blur}px)` : undefined),
                    opacity: 0,
                  }}
                />
                ),
              )}
              </div>

              {CARROTS.map((c, i) => (
                <div
                  key={`c${i}`}
                  data-carrot
                  className={`absolute left-1/2 top-1/2 aspect-[660/778] h-[54vmin] ${wc}`}
                  style={{ opacity: 0, filter: fx(c.depth === 2 ? "blur(2.5px) brightness(0.78)" : c.depth === 1 ? "brightness(0.9)" : undefined) }}
                >
                  {(i < CUTS ? ["whole", "top", "bottom"] : ["whole"]).map((part) => (
                    <div
                      key={part}
                      {...(part === "whole" ? { "data-whole": i } : { "data-half": `${i}-${part}` })}
                      className="absolute inset-0"
                      style={part === "whole" ? undefined : { visibility: "hidden" }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- recorte transparente */}
                      <img
                        src={IMG.carrot}
                        alt=""
                        width={660}
                        height={778}
                        draggable={false}
                        decoding="async"
                        className={`size-full select-none object-contain ${lite ? "" : "drop-shadow-[0_24px_30px_rgba(20,4,0,0.5)]"}`}
                        style={c.flip ? { transform: "scaleX(-1)" } : undefined}
                      />
                    </div>
                  ))}
                </div>
              ))}

              {/* brilho do corte, na linha em que a lâmina atravessou a cenoura */}
              {Array.from({ length: CUTS }).map((_, i) => (
                <div
                  key={`cut${i}`}
                  data-cut
                  className={`absolute left-1/2 top-1/2 h-[40vmin] w-[4px] rounded-full bg-gradient-to-b from-transparent via-cream-50 to-transparent ${
                    lite ? "" : "shadow-[0_0_18px_4px_rgba(255,214,150,0.55)]"
                  }`}
                  style={{ opacity: 0 }}
                />
              ))}

              {/* pedaços de cenoura e migalhas que voam em cada corte */}
              {SPARKS.map((list, k) =>
                list.map((p, j) =>
                  lite && p.lite ? null : (
                    <span
                      key={`sp${k}-${j}`}
                      data-spark={`${k}-${j}`}
                      className="absolute left-1/2 top-1/2"
                      style={{
                        width: `${p.size}vmin`,
                        height: `${p.size}vmin`,
                        marginLeft: `${-p.size / 2}vmin`,
                        marginTop: `${-p.size / 2}vmin`,
                        clipPath: p.shape,
                        background: p.color,
                        visibility: "hidden",
                      }}
                    />
                  ),
                ),
              )}

              {/* Cenouritos articulado com a katana (posicionado pelo esqueleto a cada quadro) */}
              <div data-mascot className="pointer-events-none absolute left-1/2 top-1/2 size-0" style={{ opacity: 0 }}>
                <CenouritosRig />
              </div>

              {Array.from({ length: SLICES }).map((_, i) => (
                <div key={`s${i}`} data-slice className={`absolute left-1/2 top-1/2 size-[14vmin] ${wc}`} style={{ opacity: 0 }}>
                  <div data-flip className="relative size-full" style={{ transformStyle: "preserve-3d" }}>
                    <div className="flip-face absolute inset-0">
                      {/* eslint-disable-next-line @next/next/no-img-element -- recorte transparente */}
                      <img
                        src={IMG.slice}
                        alt=""
                        width={170}
                        height={124}
                        draggable={false}
                        decoding="async"
                        className={`size-full select-none object-contain ${lite ? "" : "drop-shadow-[0_14px_18px_rgba(20,4,0,0.4)]"}`}
                      />
                    </div>
                    <div className="flip-face absolute inset-0" style={{ transform: "rotateY(180deg)" }}>
                      <Chip
                        kind={chipAt(i)}
                        shadow={false}
                        className={`size-full object-contain ${lite ? "" : "drop-shadow-[0_14px_18px_rgba(20,4,0,0.4)]"}`}
                        style={{ transform: `rotate(${(i * 47) % 360}deg) scaleX(${i % 2 ? -1 : 1})` }}
                      />
                    </div>
                  </div>
                </div>
              ))}

              <div
                data-wave
                className="absolute left-1/2 top-1/2 size-[30vmin] rounded-full border-[3px] border-cream-50/80 shadow-[0_0_60px_rgba(255,208,138,0.6)]"
                style={{ opacity: 0 }}
              />
              {/* nuvem de páprica da explosão */}
              <div
                data-dust
                className={`absolute left-1/2 top-1/2 size-[34vmin] rounded-full bg-[radial-gradient(circle,rgba(181,48,13,0.55),rgba(217,83,15,0.25)_45%,transparent_70%)] ${lite ? "" : "blur-[6px]"}`}
                style={{ opacity: 0 }}
              />

              <div
                data-bigchip
                className="absolute left-1/2 top-1/2 aspect-[720/664] h-[min(56vmin,520px)] will-change-transform"
                style={{ opacity: 0 }}
              >
                {SHARDS.map((s, i) => (
                  <div key={`sh${i}`} data-shard className="absolute inset-0 will-change-transform" style={{ clipPath: s.clip }}>
                    <Chip kind="frontal" shadow={false} eager className="size-full" />
                  </div>
                ))}
                {/* rachaduras, recortadas pelo contorno real do chip */}
                <svg
                  data-cracks
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 size-full"
                  style={{
                    opacity: 0,
                    maskImage: `url(${CHIP_IMG.src})`,
                    WebkitMaskImage: `url(${CHIP_IMG.src})`,
                    maskSize: "100% 100%",
                    WebkitMaskSize: "100% 100%",
                  }}
                >
                  {SHARDS.map((s, i) => (
                    <path key={i} d={s.crack} fill="none" stroke="#2a0904" strokeWidth="1.2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                  ))}
                </svg>
              </div>

              {/* chips quebrados que voam da explosão */}
              {BURST.map((b, i) =>
                lite && i % 2 === 1 ? null : (
                  <div
                    key={`bu${i}`}
                    data-burst
                    data-i={i}
                    className={`absolute left-1/2 top-1/2 ${wc}`}
                    style={{ width: `${b.size.toFixed(1)}vmin`, opacity: 0 }}
                  >
                    <div style={{ transform: `scaleX(${b.flip ? -1 : 1})` }}>
                      <Chip kind="quebrado" shadow={false} className={`w-full ${lite ? "" : "drop-shadow-[0_14px_18px_rgba(20,4,0,0.45)]"}`} />
                    </div>
                  </div>
                ),
              )}

              {CRUMBS.map((c, i) =>
                lite && i % 3 !== 0 ? null : (
                <span
                  key={`cr${i}`}
                  data-crumb
                  data-i={i}
                  className={`absolute left-1/2 top-1/2 ${wc}`}
                  style={{
                    width: `${c.size}vmin`,
                    height: `${c.kind === "oregano" ? c.size * 0.55 : c.size}vmin`,
                    clipPath: c.kind === "crumb" ? c.shape : undefined,
                    borderRadius: c.kind === "crumb" ? undefined : c.kind === "oregano" ? "40% 60% 45% 55%" : "50%",
                    background: particleBackground(c.kind, c.bx, c.by),
                    filter: fx(c.near ? "blur(3px)" : undefined),
                    transform: "scale(0)",
                  }}
                />
                ),
              )}
            </>
          )}

          {/* chips em órbita atrás do pote */}
          {animated && ORBIT.map((o, i) => (o.back ? orbitChip(o, i) : null))}

          {/* pote 3D: abre, enche de chips e fecha (com "reduzir movimento": imagem parada do pote fechado) */}
          <div
            data-pot
            className="absolute left-1/2 top-[46%] aspect-[900/860] w-[min(82vh,96vw)]"
            style={animated ? undefined : { transform: "translate(-50%,-50%)" }}
          >
            {animated && (
              <>
                <div
                  data-potglow
                  className="absolute left-1/2 top-[55%] size-[95%] rounded-full bg-[radial-gradient(circle,rgba(242,105,27,0.42),rgba(242,105,27,0.12)_42%,transparent_68%)]"
                  style={{ opacity: 0 }}
                />
                <div data-ring className="absolute left-1/2 top-[58%] h-[38%] w-[80%] rounded-[50%] border-2 border-carrot-500/70" style={{ opacity: 0 }} />
              </>
            )}
            <div data-pot-body className="absolute inset-0 will-change-transform">
              <Pot3D
                mode="scripted"
                stateRef={potState}
                apiRef={potApi}
                alt="Pote transparente TRINCÔ cheio de chips de cenoura, com o rótulo oficial na tampa."
                className="size-full"
              />
            </div>
          </div>

          {/* chips em órbita na frente do pote */}
          {animated && ORBIT.map((o, i) => (o.back ? null : orbitChip(o, i)))}

          {/* migalhas que assentam depois que a tampa fecha */}
          {animated &&
            SETTLE.map((m, i) =>
              lite && i % 2 === 1 ? null : (
              <span
                key={`se${i}`}
                data-settle
                data-i={i}
                className={`absolute left-1/2 top-1/2 ${wc}`}
                style={{
                  width: `${m.size}vmin`,
                  height: `${m.kind === "oregano" ? m.size * 0.55 : m.size}vmin`,
                  clipPath: m.kind === "crumb" ? m.shape : undefined,
                  borderRadius: m.kind === "crumb" ? undefined : m.kind === "oregano" ? "40% 60% 45% 55%" : "50%",
                  background: particleBackground(m.kind, m.bx, m.by),
                  filter: fx(m.depth > 1.4 ? "blur(1.5px)" : undefined),
                  opacity: 0,
                }}
              />
              ),
            )}

          {/* chips que passam rente à câmera (por cima de tudo, desfocados) */}
          {animated &&
            FLYERS.map((f, i) =>
              f.near && !(lite && f.lite) ? (
                <div
                  key={`nf${i}`}
                  data-flyer={i}
                  className={`pointer-events-none absolute left-1/2 top-1/2 ${wc}`}
                  style={{ width: `${f.size.toFixed(1)}vmin`, opacity: 0, filter: fx(`blur(${(1 + (f.depth - 2.4) * 1.6).toFixed(1)}px)`) }}
                >
                  <div style={{ transform: `scaleX(${(f.flip ? -1 : 1) * f.stretch})` }}>
                    <Chip kind={f.kind} shadow={false} className="w-full" />
                  </div>
                </div>
              ) : null,
            )}
        </div>

        {/* efeitos sonoros da cena do Cenouritos: só tocam se o visitante ligar */}
        {animated && (
          <div className="absolute right-4 top-20 z-10 sm:right-6 sm:top-24">
            <SoundToggle />
          </div>
        )}

        {/* legendas (palavra por palavra) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[7%] px-5 text-center sm:bottom-[8%]">
          {ACTS.map((a, i) => (
            <p
              key={a.caption}
              data-caption
              className={`absolute inset-x-5 bottom-0 font-display text-[clamp(1.8rem,4.2vw,3.4rem)] font-black uppercase leading-[1.12] ${
                a.dark ? "text-cream-50" : "text-maroon-900"
              } ${!animated && i < 3 ? "hidden" : ""}`}
              style={{ opacity: animated ? 0 : 1 }}
            >
              {a.caption.split(" ").map((w, k) => (
                <span key={k}>
                  {k > 0 && " "}
                  <span className="-mb-[0.14em] -mt-[0.22em] inline-block overflow-hidden pb-[0.14em] pt-[0.22em] align-bottom">
                    <span data-cw className="inline-block">
                      {w}
                    </span>
                  </span>
                </span>
              ))}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
