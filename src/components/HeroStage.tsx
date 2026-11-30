"use client";

/**
 * Palco do topo (ocupa a tela toda): o Cenouritos no centro e chips reais em duas camadas (atrás e na frente dele).
 * Quando a abertura termina, tudo "pousa" no lugar; depois os chips flutuam devagar,
 * reagem ao mouse (parallax por profundidade) e se afastam na rolagem.
 */
import { useEffect, useRef } from "react";
import { onIntroReveal } from "@/lib/introGate";
import { useLiteMode } from "@/lib/useLiteMode";
import { Chip, type ChipKind } from "./Chip";
import { HeroMascot } from "./HeroMascot";

type HeroChip = {
  kind: ChipKind;
  x: number; // posição em % do palco
  y: number;
  w: number; // largura em % do palco
  z: number; // profundidade: < 1 atrás do pote, >= 1 na frente
  rot: number;
  flip?: boolean;
  stretch?: number;
};

const HERO_CHIPS: HeroChip[] = [
  { kind: "lateral", x: 24, y: 30, w: 7, z: 0.45, rot: 24 },
  { kind: "diagonal", x: 77, y: 27, w: 6, z: 0.4, rot: -64, flip: true },
  { kind: "inclinado", x: 63, y: 9, w: 4.5, z: 0.3, rot: 120 },
  { kind: "frontal", x: 9, y: 48, w: 10, z: 1.05, rot: -18, stretch: 0.92 },
  { kind: "inclinado", x: 91, y: 50, w: 11, z: 1.15, rot: 152, flip: true },
  { kind: "quebrado", x: 4, y: 72, w: 9, z: 1.35, rot: 198 },
  { kind: "diagonal", x: 96, y: 74, w: 12, z: 1.8, rot: -128, flip: true, stretch: 0.94 },
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function HeroStage() {
  const lite = useLiteMode();
  const stage = useRef<HTMLDivElement>(null);
  const potRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const el = stage.current;
    // no celular, nada de loop por quadro: os chips flutuam só com CSS
    if (!el || !potRef.current || lite || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fine = window.matchMedia("(pointer: fine)").matches;
    let raf = 0;
    let visible = true;
    let landedAt = -1; // segundos desde o início, quando a abertura terminou
    const t0 = performance.now();
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    let scroll = 0;

    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onScroll = () => {
      scroll = Math.min(window.scrollY, window.innerHeight * 1.2);
    };

    const frame = () => {
      raf = 0;
      if (!visible || document.hidden) return;
      const t = (performance.now() - t0) / 1000;
      const since = landedAt < 0 ? -1 : t - landedAt;
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;

      // Cenouritos: sobe e cresce ao entrar, depois flutua
      const enter = since < 0 ? 0 : 1 - Math.pow(1 - clamp01(since / 1.25), 3);
      const bob = Math.sin(t * 0.9) * 6;
      potRef.current!.style.transform = `translate3d(${(mouse.x * 8).toFixed(2)}px, ${((1 - enter) * 70 + bob + mouse.y * 6 - scroll * 0.06).toFixed(2)}px, 0) scale(${(0.9 + 0.1 * enter).toFixed(4)}) rotate(${(Math.sin(t * 0.5) * 1.2 - 1).toFixed(2)}deg)`;
      potRef.current!.style.opacity = enter.toFixed(3);

      HERO_CHIPS.forEach((c, i) => {
        const node = chipRefs.current[i];
        if (!node) return;
        const phase = i * 1.7;
        // chegada com um leve passo além (back-out)
        const k = clamp01((since - 0.25 - i * 0.07) / 1.1);
        const land = since < 0 ? 0 : 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);
        const spread = (1 - land) * (c.z > 1 ? 1.6 : 0.8);
        const ox = (c.x - 50) * spread * 1.4;
        const oy = (c.y - 50) * spread * 1.4 + (1 - land) * 40;
        const amp = 0.6 + c.z * 0.6;
        const fx = (Math.sin(t * 0.37 + phase) * 7 + Math.sin(t * 0.83 + phase * 2) * 3) * amp;
        const fy = (Math.sin(t * 0.52 + phase * 1.3) * 10 + Math.cos(t * 0.29 + phase) * 4) * amp;
        const rot = c.rot + Math.sin(t * 0.31 + phase) * 9 + (1 - land) * 90 * (i % 2 ? 1 : -1);
        const rx = Math.sin(t * 0.43 + phase) * 22;
        const ry = Math.cos(t * 0.37 + phase * 0.7) * 26;
        const px = mouse.x * (c.z - 0.9) * 26;
        const py = mouse.y * (c.z - 0.9) * 18 - scroll * (c.z - 0.6) * 0.18;
        node.style.transform = `translate3d(calc(-50% + ${(fx + px).toFixed(2)}px + ${ox.toFixed(2)}%), calc(-50% + ${(fy + py).toFixed(2)}px + ${oy.toFixed(2)}%), 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotate(${rot.toFixed(2)}deg) scale(${(0.6 + 0.4 * Math.min(land, 1)).toFixed(3)})`;
        node.style.opacity = clamp01(land * 1.4).toFixed(3);
      });
      raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    io.observe(el);
    if (fine) window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", kick);
    const offReveal = onIntroReveal(() => {
      landedAt = (performance.now() - t0) / 1000;
    });
    kick();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      offReveal();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", kick);
    };
  }, [lite]);

  const renderChip = (c: HeroChip, i: number) => {
    const back = c.z < 1;
    const blur = back ? (1 - c.z) * 4 : c.z > 1.6 ? 2.2 : 0;
    const brightness = back ? 0.55 + c.z * 0.5 : 1;
    if (lite) {
      // versão leve: posição fixa + flutuação em CSS (só transform), sem desfoque
      return (
        <div
          key={i}
          className="hero-chip absolute"
          style={{ left: `${c.x}%`, top: `${c.y}%`, width: `${c.w}%`, transform: "translate(-50%,-50%)", opacity: back ? 0.75 : 1, zIndex: back ? 0 : 2 }}
        >
          <div className={i % 2 ? "animate-float-slow" : "animate-float"} style={{ ["--r" as string]: `${c.rot}deg`, animationDelay: `${-i * 1.3}s` }}>
            <div style={{ transform: `scaleX(${(c.flip ? -1 : 1) * (c.stretch ?? 1)})` }}>
              <Chip kind={c.kind} shadow={false} eager className="w-full" />
            </div>
          </div>
        </div>
      );
    }
    return (
      <div
        key={i}
        ref={(node) => {
          chipRefs.current[i] = node;
        }}
        className="hero-chip absolute will-change-transform"
        style={{
          left: `${c.x}%`,
          top: `${c.y}%`,
          width: `${c.w}%`,
          transform: `translate3d(-50%,-50%,0) rotate(${c.rot}deg)`,
          filter: `blur(${blur.toFixed(1)}px) brightness(${brightness.toFixed(2)})`,
          zIndex: back ? 0 : 2,
        }}
      >
        <div style={{ transform: `scaleX(${(c.flip ? -1 : 1) * (c.stretch ?? 1)})` }}>
          <Chip kind={c.kind} shadow={false} eager className={`w-full ${back ? "" : "drop-shadow-[0_22px_24px_rgba(20,4,0,0.5)]"}`} />
        </div>
      </div>
    );
  };

  return (
    <div ref={stage} className="pointer-events-none absolute inset-0 z-10" style={{ perspective: "900px" }}>
      <div aria-hidden="true">{HERO_CHIPS.map((c, i) => (c.z < 1 ? renderChip(c, i) : null))}</div>
      {/* Cenouritos: em pé no centro, com as pernas na frente do "CROCANTE." */}
      <div className="absolute left-1/2 top-[calc(var(--tl)+var(--gap))] w-[var(--mw)] -translate-x-1/2">
        <div ref={potRef} className={`pointer-events-auto relative z-[1] ${lite ? "animate-float-slow" : "will-change-transform"}`}>
          <div aria-hidden="true" className="absolute inset-x-[16%] -bottom-[3%] h-[9%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(20,4,0,0.6),transparent)]" />
          <HeroMascot />
        </div>
      </div>
      <div aria-hidden="true">{HERO_CHIPS.map((c, i) => (c.z >= 1 ? renderChip(c, i) : null))}</div>
    </div>
  );
}
