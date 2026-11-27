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
import { useReducedMotion } from "@/lib/useReducedMotion";
import { CHIP_IMG, Chip } from "./Chip";
import { Pot3D } from "./Pot3D";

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
   "near" = passam rente à câmera nas viradas de ato; os demais flutuam ao fundo, em parallax. */
const FLYERS = (() => {
  const rand = seeded(314);
  const nearTimes = [2.3, 4.82, 6.5, 7.55];
  return Array.from({ length: 18 }, (_, i) => {
    const near = i < nearTimes.length;
    const depth = near ? 2.8 + rand() * 1.4 : 0.22 + rand() * 0.85;
    const start = near ? nearTimes[i] : rand() * 2.6;
    return {
      near,
      depth,
      start,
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
      broken: !near && i % 3 === 0 ? jaggedPolygon(rand, 6, 34, 50) : undefined,
      lite: !near && i % 2 === 1,
    };
  });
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
        const pot = potState.current;
        const drawPot = () => potApi.current?.render();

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
        gsap.set(cuts, { scaleX: 0, opacity: 1 });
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
        Object.assign(pot, POT_OPEN);

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 1,
            invalidateOnRefresh: true,
          },
          onUpdate: drawPot,
        });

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
        motes.forEach((el, i) => {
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
        tl.to(
          carrots,
          {
            x: (i: number) => (i - 2) * W() * 0.035,
            y: (i: number) => (i - 2) * H() * 0.015,
            rotation: (i: number) => 90 + (i - 2) * 6,
            rotationY: 0,
            scale: 0.95,
            duration: 0.8,
            ease: "power3.inOut",
            stagger: 0.04,
          },
          2.55,
        );
        cuts.forEach((el, i) => {
          tl.to(el, { scaleX: 1, duration: 0.18, ease: "power2.out" }, 3.3 + i * 0.08);
          tl.to(el, { opacity: 0, duration: 0.2 }, 3.5 + i * 0.08);
        });
        tl.to(carrots, { scale: 0.3, opacity: 0, duration: 0.35, ease: "power2.in", stagger: 0.03 }, 3.48);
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
        crumbs.forEach((el, i) => {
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
          .to({}, { duration: 0.6 }, 11.7);
      }, root);

      ScrollTrigger.refresh();
    })();

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [animated]);

  const word = (dark: boolean): CSSProperties => ({
    WebkitTextStroke: dark ? "2px rgba(248,238,221,0.22)" : "2px rgba(53,12,5,0.14)",
  });

  return (
    <section
      ref={root}
      aria-labelledby="sequencia-titulo"
      className={animated ? "relative h-[540vh] sm:h-[600vh]" : "relative"}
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
        <div aria-hidden="true" className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
          {animated && (
            <>
              {/* chips ao fundo, em vários planos (parallax) */}
              {FLYERS.map((f, i) =>
                f.near ? null : (
                  <div
                    key={`fl${i}`}
                    data-flyer={i}
                    className={`absolute left-1/2 top-1/2 w-[11vmin] will-change-transform ${f.lite ? "max-sm:hidden" : ""}`}
                    style={{
                      opacity: 0,
                      filter: `blur(${f.depth < 0.45 ? 2.2 : f.depth < 0.7 ? 1 : 0}px) brightness(${(0.62 + f.depth * 0.38).toFixed(2)})`,
                    }}
                  >
                    <div style={{ transform: `scaleX(${(f.flip ? -1 : 1) * f.stretch})`, clipPath: f.broken }}>
                      <Chip shadow={false} className="w-full drop-shadow-[0_10px_14px_rgba(20,4,0,0.4)]" />
                    </div>
                  </div>
                ),
              )}

              {/* migalhas e temperos no ar */}
              {MOTES.map((m, i) => (
                <span
                  key={`mo${i}`}
                  data-mote
                  className={`absolute left-1/2 top-1/2 will-change-transform ${m.lite ? "max-sm:hidden" : ""}`}
                  style={{
                    width: `${m.size}vmin`,
                    height: `${m.kind === "oregano" ? m.size * 0.55 : m.size}vmin`,
                    clipPath: m.kind === "crumb" ? m.shape : undefined,
                    borderRadius: m.kind === "crumb" ? undefined : m.kind === "oregano" ? "40% 60% 45% 55%" : "50%",
                    background: particleBackground(m.kind, m.bx, m.by),
                    filter: m.blur ? `blur(${m.blur}px)` : undefined,
                    opacity: 0,
                  }}
                />
              ))}

              {CARROTS.map((c, i) => (
                <div
                  key={`c${i}`}
                  data-carrot
                  className="absolute left-1/2 top-1/2 aspect-[660/778] h-[54vmin] will-change-transform"
                  style={{ opacity: 0, filter: c.depth === 2 ? "blur(2.5px) brightness(0.78)" : c.depth === 1 ? "brightness(0.9)" : undefined }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- recorte transparente */}
                  <img
                    src={IMG.carrot}
                    alt=""
                    width={660}
                    height={778}
                    draggable={false}
                    decoding="async"
                    className="size-full select-none object-contain drop-shadow-[0_24px_30px_rgba(20,4,0,0.5)]"
                    style={c.flip ? { transform: "scaleX(-1)" } : undefined}
                  />
                </div>
              ))}

              {[0, 1, 2].map((i) => (
                <div
                  key={`cut${i}`}
                  data-cut
                  className="absolute left-[10%] right-[10%] h-[2px] origin-left bg-gradient-to-r from-transparent via-cream-50 to-transparent"
                  style={{ top: `${44 + i * 6}%`, transform: "scaleX(0)" }}
                />
              ))}

              {Array.from({ length: SLICES }).map((_, i) => (
                <div key={`s${i}`} data-slice className="absolute left-1/2 top-1/2 size-[14vmin] will-change-transform" style={{ opacity: 0 }}>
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
                        className="size-full select-none object-contain drop-shadow-[0_14px_18px_rgba(20,4,0,0.4)]"
                      />
                    </div>
                    <div className="flip-face absolute inset-0" style={{ transform: "rotateY(180deg)" }}>
                      <Chip
                        shadow={false}
                        className="size-full object-contain drop-shadow-[0_14px_18px_rgba(20,4,0,0.4)]"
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
                className="absolute left-1/2 top-1/2 size-[34vmin] rounded-full bg-[radial-gradient(circle,rgba(181,48,13,0.55),rgba(217,83,15,0.25)_45%,transparent_70%)] blur-[6px]"
                style={{ opacity: 0 }}
              />

              <div
                data-bigchip
                className="absolute left-1/2 top-1/2 aspect-[378/479] h-[min(64vmin,600px)] will-change-transform"
                style={{ opacity: 0 }}
              >
                {SHARDS.map((s, i) => (
                  <div key={`sh${i}`} data-shard className="absolute inset-0 will-change-transform" style={{ clipPath: s.clip }}>
                    <Chip shadow={false} className="size-full" />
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

              {CRUMBS.map((c, i) => (
                <span
                  key={`cr${i}`}
                  data-crumb
                  className={`absolute left-1/2 top-1/2 will-change-transform ${c.lite ? "max-sm:hidden" : ""}`}
                  style={{
                    width: `${c.size}vmin`,
                    height: `${c.kind === "oregano" ? c.size * 0.55 : c.size}vmin`,
                    clipPath: c.kind === "crumb" ? c.shape : undefined,
                    borderRadius: c.kind === "crumb" ? undefined : c.kind === "oregano" ? "40% 60% 45% 55%" : "50%",
                    background: particleBackground(c.kind, c.bx, c.by),
                    filter: c.near ? "blur(3px)" : undefined,
                    transform: "scale(0)",
                  }}
                />
              ))}
            </>
          )}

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

          {/* chips que passam rente à câmera (por cima de tudo, desfocados) */}
          {animated &&
            FLYERS.map((f, i) =>
              f.near ? (
                <div
                  key={`nf${i}`}
                  data-flyer={i}
                  className="pointer-events-none absolute left-1/2 top-1/2 w-[16vmin] will-change-transform"
                  style={{ opacity: 0, filter: "blur(2.5px)" }}
                >
                  <div style={{ transform: `scaleX(${(f.flip ? -1 : 1) * f.stretch})` }}>
                    <Chip shadow={false} className="w-full" />
                  </div>
                </div>
              ) : null,
            )}
        </div>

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
