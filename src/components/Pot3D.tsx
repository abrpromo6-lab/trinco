"use client";

/**
 * Pote TRINCÔ em 3D (three.js, carregado sob demanda).
 *  - "idle": pote fechado balançando devagar (Hero e aba "Pote").
 *  - "scripted": quem controla é a sequência de rolagem, via stateRef + apiRef.render().
 * Antes do 3D carregar (e com "reduzir movimento") aparece a imagem estática do mesmo pote.
 */
import { useEffect, useRef, useState, type MutableRefObject } from "react";
import type { PotScene } from "@/lib/potScene";
import { isLiteDevice } from "@/lib/device";
import { POT_CLOSED, type PotState } from "@/lib/potState";
import { useReducedMotion } from "@/lib/useReducedMotion";

export const POT_STILL = { src: "/images/real/pote-3d.webp", w: 900, h: 860 } as const;

type Props = {
  mode: "idle" | "scripted";
  className?: string;
  alt?: string;
  eager?: boolean;
  stateRef?: MutableRefObject<PotState>;
  apiRef?: MutableRefObject<{ render: () => void } | null>;
};

export function Pot3D({ mode, className = "", alt = "", eager = false, stateRef, apiRef }: Props) {
  const reduced = useReducedMotion();
  const mount = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // no celular, o pote parado do topo e da aba "Pote" é a imagem (sem 3D em tempo real)
    if (reduced || !mount.current || (mode === "idle" && isLiteDevice())) return;
    const el = mount.current;
    let scene: PotScene | undefined;
    let raf = 0;
    let visible = false;
    let cancelled = false;
    const t0 = performance.now();

    const loop = () => {
      if (!scene || !visible || document.hidden) {
        raf = 0;
        return;
      }
      const t = (performance.now() - t0) / 1000;
      scene.set({ ...POT_CLOSED, yaw: Math.sin(t * 0.45) * 0.42 });
      scene.render();
      raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (mode === "idle" && !raf && visible && scene) raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        kick();
      },
      { rootMargin: "100px" },
    );
    io.observe(el);
    const ro = new ResizeObserver(() => scene?.resize());
    ro.observe(el);
    document.addEventListener("visibilitychange", kick);

    (async () => {
      const [THREE, { createPotScene }] = await Promise.all([import("three"), import("@/lib/potScene")]);
      if (cancelled) return;
      scene = createPotScene(THREE, el, { onReady: () => !cancelled && setReady(true) });
      requestAnimationFrame(() => scene?.resize());
      if (mode === "scripted") {
        const api = {
          render: () => {
            if (!scene) return;
            scene.set(stateRef?.current ?? POT_CLOSED);
            scene.render();
          },
        };
        if (apiRef) apiRef.current = api;
        api.render();
      } else {
        scene.set(POT_CLOSED);
        scene.render();
        kick();
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", kick);
      if (apiRef) apiRef.current = null;
      scene?.dispose();
    };
  }, [reduced, mode, stateRef, apiRef]);

  // Na sequência, a imagem parada só aparece com "reduzir movimento"; no modo idle ela segura o lugar até o 3D ficar pronto.
  const still = mode === "scripted" ? (reduced ? "opacity-100" : "hidden") : reduced || !ready ? "opacity-100" : "opacity-0";
  return (
    <div className={`relative ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- imagem estática do mesmo pote 3D */}
      <img
        src={POT_STILL.src}
        width={POT_STILL.w}
        height={POT_STILL.h}
        alt={alt}
        draggable={false}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding="async"
        className={`absolute inset-0 size-full select-none object-contain transition-opacity duration-500 ${still}`}
      />
      <div
        ref={mount}
        aria-hidden="true"
        className={`absolute inset-0 ${mode === "scripted" ? "" : `transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}`}
      />
    </div>
  );
}
