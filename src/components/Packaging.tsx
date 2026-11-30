"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { NUTRITION } from "@/lib/site";
import { Pot3D } from "./Pot3D";
import { splitWords } from "@/lib/splitWords";
import { Reveal } from "./Reveal";

/* Camadas da borda da tampa (dão espessura ao disco quando ele gira). */
const RIM_LAYERS = [-5, -3.5, -2, -0.5, 1, 2.5, 4, 5.5];

const PARTS = [
  {
    id: "tampa",
    title: "Tampa",
    text: "Marca, slogan e cor em destaque.",
  },
  {
    id: "fundo",
    title: "Fundo",
    text: "Tabela nutricional e ingredientes.",
  },
  {
    id: "pote",
    title: "Pote transparente",
    text: "O produto à vista.",
  },
] as const;

type PartId = (typeof PARTS)[number]["id"];
type Gsap = (typeof import("gsap"))["gsap"];

export function Packaging() {
  const [active, setActive] = useState<PartId>("tampa");
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const sceneRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const liftRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const gsapRef = useRef<Gsap | null>(null);
  const firstRun = useRef(true);

  const showJar = active === "pote";
  const flipped = active === "fundo";

  /* Virada da tampa: ergue, gira com luz passando pela superfície e assenta com um leve quique. */
  useEffect(() => {
    const disc = discRef.current;
    if (!disc) return;
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const target = flipped ? 180 : 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      disc.style.transform = `rotateY(${target}deg)`;
      return;
    }
    let cancelled = false;
    let tl: { kill: () => void } | undefined;
    const light = (deg: number) => {
      const a = (deg * Math.PI) / 180;
      disc.style.setProperty("--lx", `${(50 - 70 * Math.sin(a)).toFixed(1)}%`);
      disc.style.setProperty("--lo", (0.55 * Math.abs(Math.sin(a))).toFixed(3));
      disc.style.setProperty("--ls", ((1 - Math.abs(Math.cos(a))) * 0.4).toFixed(3));
    };
    (async () => {
      const gsap = gsapRef.current ?? (await import("gsap")).gsap;
      gsapRef.current = gsap;
      if (cancelled) return;
      tl = gsap
        .timeline()
        .to(liftRef.current, { y: -22, scale: 1.07, rotationX: -14, duration: 0.38, ease: "power2.out" }, 0)
        .to(shadowRef.current, { scale: 0.78, opacity: 0.45, duration: 0.38, ease: "power2.out" }, 0)
        .to(
          disc,
          {
            rotationY: target,
            duration: 1.05,
            ease: "power3.inOut",
            onUpdate: () => light(Number(gsap.getProperty(disc, "rotationY"))),
          },
          0.08,
        )
        .to(liftRef.current, { y: 0, scale: 1, rotationX: 0, duration: 0.6, ease: "back.out(1.7)" }, 0.78)
        .to(shadowRef.current, { scale: 1, opacity: 1, duration: 0.6, ease: "power2.out" }, 0.78);
    })();
    return () => {
      cancelled = true;
      tl?.kill();
    };
  }, [flipped]);

  /* Inclinação suave do disco seguindo o mouse. */
  useEffect(() => {
    const scene = sceneRef.current;
    const tilt = tiltRef.current;
    if (!scene || !tilt || !window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const cur = { x: 0, y: 0 };
    const goal = { x: 0, y: 0 };
    const step = () => {
      cur.x += (goal.x - cur.x) * 0.1;
      cur.y += (goal.y - cur.y) * 0.1;
      tilt.style.transform = `rotateX(${cur.y.toFixed(2)}deg) rotateY(${cur.x.toFixed(2)}deg)`;
      raf = Math.abs(goal.x - cur.x) + Math.abs(goal.y - cur.y) > 0.02 ? requestAnimationFrame(step) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    const onMove = (e: PointerEvent) => {
      const r = scene.getBoundingClientRect();
      goal.x = ((e.clientX - r.left) / r.width - 0.5) * 12;
      goal.y = -((e.clientY - r.top) / r.height - 0.5) * 10;
      kick();
    };
    const onLeave = () => {
      goal.x = 0;
      goal.y = 0;
      kick();
    };
    scene.addEventListener("pointermove", onMove);
    scene.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      scene.removeEventListener("pointermove", onMove);
      scene.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const delta = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (i + delta + PARTS.length) % PARTS.length;
    setActive(PARTS[next].id);
    tabsRef.current[next]?.focus();
  };

  return (
    <section
      id="embalagem"
      aria-labelledby="embalagem-titulo"
      className="relative z-[2] -mt-10 overflow-hidden rounded-t-[2.5rem] bg-cream-50 py-24 text-maroon-900 shadow-[0_-30px_60px_-30px_rgba(20,4,0,0.55)] sm:-mt-14 sm:rounded-t-[3.5rem] sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-3xl">
          <Reveal variant="title">
            {splitWords(
              <h2 id="embalagem-titulo" className="font-display text-[clamp(3rem,6.6vw,6rem)] font-black uppercase leading-[1.12]">
                Pensada para destacar o produto.
              </h2>
            )}
          </Reveal>
        </div>

        <div className="mt-16 grid items-center gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
          {/* Visual */}
          <Reveal>
            <div
              id="embalagem-painel"
              role="tabpanel"
              aria-labelledby={`tab-${active}`}
              className="relative mx-auto aspect-square w-full max-w-[580px]"
            >
              <div aria-hidden="true" className="absolute inset-[4%] rounded-full bg-cream-200" />
              <div aria-hidden="true" className="speckle absolute inset-0 opacity-50" />

              <div
                ref={sceneRef}
                className={`flip-scene absolute inset-[9%] transition-[opacity,transform] duration-700 ${
                  showJar ? "pointer-events-none scale-90 opacity-0" : "scale-100 opacity-100"
                }`}
              >
                <div ref={shadowRef} aria-hidden="true" className="absolute inset-x-[12%] -bottom-[7%] h-[12%] rounded-[50%] bg-maroon-900/30 blur-[22px]" />
                <div ref={tiltRef} className="relative size-full" style={{ transformStyle: "preserve-3d" }}>
                  <div ref={liftRef} className="relative size-full" style={{ transformStyle: "preserve-3d" }}>
                    <div ref={discRef} className="relative size-full" style={{ transformStyle: "preserve-3d" }}>
                      {RIM_LAYERS.map((z) => (
                        <div key={z} aria-hidden="true" className="absolute inset-[3%] rounded-full bg-[#c9ab82]" style={{ transform: `translateZ(${z}px)` }} />
                      ))}
                      <div className="flip-face absolute inset-0" style={{ transform: "translateZ(6px)" }}>
                        <Image
                          src="/images/rotulo-frontal-circ.webp"
                          alt={flipped ? "" : "Rótulo frontal da tampa TRINCÔ: logotipo, “Chips de cenoura”, foto dos chips com cenoura, o slogan “A cenoura nunca foi tão crocante.” e peso líquido de 40 g"}
                          fill
                          sizes="(min-width: 1024px) 500px, 85vw"
                          className="rounded-full object-cover shadow-[0_40px_70px_-25px_rgba(53,12,5,0.55)]"
                        />
                        <span aria-hidden="true" className="lid-light absolute inset-[3%] rounded-full" />
                      </div>
                      <div className="flip-face absolute inset-0" style={{ transform: "rotateY(180deg) translateZ(6px)" }}>
                        <Image
                          src="/images/rotulo-traseiro-circ.webp"
                          alt={
                            flipped
                              ? `Rótulo traseiro TRINCÔ com informação nutricional (porção de ${NUTRITION.portion}: ${NUTRITION.energy}, ${NUTRITION.sodium} de sódio) e ingredientes: ${NUTRITION.ingredients.join(", ")}`
                              : ""
                          }
                          fill
                          sizes="(min-width: 1024px) 500px, 85vw"
                          className="rounded-full object-cover shadow-[0_40px_70px_-25px_rgba(53,12,5,0.55)]"
                        />
                        <span aria-hidden="true" className="lid-light absolute inset-[3%] rounded-full" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div
                className={`absolute inset-[6%] flex items-center justify-center transition-[opacity,transform] duration-700 ${
                  showJar ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
                }`}
                aria-hidden={!showJar}
              >
                {showJar && (
                  <Pot3D
                    mode="idle"
                    alt="Pote transparente TRINCÔ cheio de chips de cenoura, com o rótulo oficial na tampa."
                    className="size-full"
                  />
                )}
              </div>
            </div>
          </Reveal>

          {/* Partes da embalagem */}
          <div>
            <div role="tablist" aria-label="Partes da embalagem" aria-orientation="vertical" className="flex flex-col border-b border-maroon-900/12">
              {PARTS.map((p, i) => {
                const selected = p.id === active;
                return (
                  <Reveal key={p.id} delay={i * 90}>
                    <button
                      ref={(el) => {
                        tabsRef.current[i] = el;
                      }}
                      id={`tab-${p.id}`}
                      role="tab"
                      type="button"
                      aria-selected={selected}
                      aria-controls="embalagem-painel"
                      tabIndex={selected ? 0 : -1}
                      onClick={() => setActive(p.id)}
                      onKeyDown={(e) => onKey(e, i)}
                      className={`group relative w-full border-t py-7 text-left transition-colors duration-300 ${
                        selected ? "border-maroon-900/40" : "border-maroon-900/12 hover:border-maroon-900/30"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute -top-px left-0 h-[2px] bg-carrot-500 transition-[width] duration-500 ${selected ? "w-full" : "w-0"}`}
                      />
                      <span
                        className={`block font-display text-4xl font-black uppercase leading-[1.12] transition-colors sm:text-5xl ${
                          selected ? "text-maroon-900" : "text-maroon-900/35 group-hover:text-maroon-900/65"
                        }`}
                      >
                        {p.title}
                      </span>
                      <span
                        className={`grid transition-[grid-template-rows,opacity] duration-500 ${
                          selected ? "mt-3 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                        }`}
                      >
                        <span className="overflow-hidden leading-relaxed text-maroon-800/75">{p.text}</span>
                      </span>
                    </button>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
