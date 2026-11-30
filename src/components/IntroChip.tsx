"use client";

import { useEffect, useRef, useState } from "react";
import { markIntroDone } from "@/lib/introGate";
import { Logo } from "./Logo";

type Phase = "intro" | "broken" | "reveal" | "done";

/**
 * Abertura do site: um chip TRINCÔ em 3D entra girando, racha e explode,
 * e os pedaços voam por cima do site enquanto ele aparece.
 * - three.js é carregado sob demanda;
 * - "Pular" encerra na hora;
 * - sem WebGL ou com "reduzir movimento" ativo, a abertura não aparece.
 */
export function IntroChip() {
  const [phase, setPhase] = useState<Phase>("intro");
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{ dispose: () => void } | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    // Com "reduzir movimento", o CSS já esconde a abertura; não carregamos a cena 3D.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      markIntroDone();
      return;
    }
    let cancelled = false;
    root.style.overflow = "hidden";
    // segurança: se a cena 3D demorar demais, libera o site
    const failsafe = window.setTimeout(() => {
      markIntroDone();
      setPhase((p) => (p === "intro" || p === "broken" ? "done" : p));
    }, 6000);

    (async () => {
      try {
        const [THREE, { createChipScene }] = await Promise.all([import("three"), import("@/lib/chipScene")]);
        if (cancelled || !mountRef.current) return;
        sceneRef.current = createChipScene(THREE, mountRef.current, {
          onBreak: () => setPhase("broken"),
          onReveal: () => {
            root.style.overflow = "";
            markIntroDone();
            setPhase("reveal");
          },
          onEnd: () => setPhase("done"),
        });
      } catch {
        markIntroDone();
        setPhase("done");
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(failsafe);
      sceneRef.current?.dispose();
      sceneRef.current = null;
      root.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (phase !== "done") return;
    markIntroDone();
    sceneRef.current?.dispose();
    sceneRef.current = null;
    document.documentElement.style.overflow = "";
  }, [phase]);

  if (phase === "done") return null;

  const revealing = phase === "reveal";
  const broken = phase !== "intro";

  return (
    <div className={`intro-root fixed inset-0 z-[70] ${revealing ? "pointer-events-none" : ""}`} aria-hidden={revealing || undefined}>
      {/* Fundo da abertura */}
      <div
        className={`absolute inset-0 bg-maroon-900 transition-opacity duration-700 ease-out ${revealing ? "opacity-0" : "opacity-100"}`}
      >
        <div className="absolute left-1/2 top-[45%] size-[70vmin] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgba(217,83,15,0.35),rgba(217,83,15,0.21)_45%,transparent)]" />
        <div className="speckle absolute left-1/2 top-[45%] size-[90vmin] -translate-x-1/2 -translate-y-1/2 opacity-50" />
      </div>

      {/* Clarão do estalo */}
      {broken && (
        <div className="intro-flash pointer-events-none absolute left-1/2 top-[45%] size-[80vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,190,110,0.85),rgba(242,105,27,0.35)_40%,transparent_70%)]" />
      )}

      {/* Cena 3D */}
      <div ref={mountRef} className="absolute inset-0" />

      {/* Assinatura */}
      <div
        className={`absolute inset-x-0 bottom-[11%] flex flex-col items-center gap-4 text-center transition-all duration-500 ${
          broken ? "translate-y-4 opacity-0" : "opacity-100"
        }`}
      >
        <span className="intro-fade-in text-4xl sm:text-5xl">
          <Logo />
        </span>
        <p className="intro-fade-in text-cream-100/75 [animation-delay:0.45s]">
          A cenoura nunca foi tão crocante.
        </p>
      </div>

      {!revealing && (
        <button
          type="button"
          onClick={() => setPhase("done")}
          className="absolute bottom-6 right-6 rounded-full border border-cream-50/20 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-cream-100/70 transition-colors hover:border-cream-50/50 hover:text-cream-50"
        >
          Pular
        </button>
      )}
    </div>
  );
}
