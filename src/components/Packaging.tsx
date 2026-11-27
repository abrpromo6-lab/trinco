"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import { NUTRITION } from "@/lib/site";
import { Pot3D } from "./Pot3D";
import { Reveal } from "./Reveal";

const PARTS = [
  {
    id: "tampa",
    title: "Tampa",
    text: "Marca, slogan e cor em destaque.",
  },
  {
    id: "fundo",
    title: "Fundo",
    text: "Tabela nutricional, ingredientes e alérgicos.",
  },
  {
    id: "pote",
    title: "Pote transparente",
    text: "O produto à vista.",
  },
] as const;

type PartId = (typeof PARTS)[number]["id"];

export function Packaging() {
  const [active, setActive] = useState<PartId>("tampa");
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const delta = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (i + delta + PARTS.length) % PARTS.length;
    setActive(PARTS[next].id);
    tabsRef.current[next]?.focus();
  };

  const showJar = active === "pote";
  const flipped = active === "fundo";

  return (
    <section id="embalagem" aria-labelledby="embalagem-titulo" className="relative overflow-hidden bg-cream-50 py-24 text-maroon-900 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-3xl">
          <Reveal>
            <h2 id="embalagem-titulo" className="font-display text-[clamp(3rem,6.6vw,6rem)] font-black uppercase leading-[1.12]">
              Pensada para destacar o produto.
            </h2>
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
                className={`flip-scene absolute inset-[9%] transition-[opacity,transform] duration-700 ${
                  showJar ? "pointer-events-none scale-90 opacity-0" : "scale-100 opacity-100"
                }`}
              >
                <div className="flip-card relative size-full" style={{ transform: `rotateY(${flipped ? 180 : 0}deg)` }}>
                  <div className="flip-face absolute inset-0">
                    <Image
                      src="/images/rotulo-frontal-circ.webp"
                      alt={flipped ? "" : "Rótulo frontal da tampa TRINCÔ: logotipo, “Chips de cenoura” e o slogan “A cenoura nunca foi tão crocante.”"}
                      fill
                      sizes="(min-width: 1024px) 500px, 85vw"
                      className="rounded-full object-cover shadow-[0_40px_70px_-25px_rgba(53,12,5,0.55)]"
                    />
                  </div>
                  <div className="flip-face absolute inset-0 [transform:rotateY(180deg)]">
                    <Image
                      src="/images/rotulo-traseiro-circ.webp"
                      alt={
                        flipped
                          ? `Rótulo traseiro TRINCÔ com informação nutricional (porção de ${NUTRITION.portion}), ingredientes, alérgicos, conservação e peso líquido de ${NUTRITION.netWeight}`
                          : ""
                      }
                      fill
                      sizes="(min-width: 1024px) 500px, 85vw"
                      className="rounded-full object-cover shadow-[0_40px_70px_-25px_rgba(53,12,5,0.55)]"
                    />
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
