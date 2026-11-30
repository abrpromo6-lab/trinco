import Image from "next/image";
import type { ReactNode } from "react";
import { NUTRITION } from "@/lib/site";
import { CountUp } from "./CountUp";
import { splitWords } from "@/lib/splitWords";
import { Reveal } from "./Reveal";

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className="size-9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);

/* Mosaico: cada benefício é um cartão com cor e ícone próprios. */
const BENEFITS = [
  {
    title: "Feito com cenoura",
    note: "Cenoura, farinha de arroz e temperos",
    tone: "bg-carrot-500 text-maroon-950",
    sub: "text-maroon-950/70",
    icon: icon(
      <>
        <path d="M22 10 C18 6 10 14 5 27 C18 22 26 14 22 10 Z" />
        <path d="M22 10 L24 3.5 M22 10 L28.5 8 M22 10 L27.5 13" />
        <path d="M12.5 15.5 L15.5 18.5 M9.5 21 L12 23.5 M16.5 12 L18.5 14" />
      </>,
    ),
  },
  {
    title: "Assado na air fryer",
    note: "Sem fritura por imersão",
    tone: "bg-cream-50 text-maroon-900",
    sub: "text-maroon-800/70",
    icon: icon(
      <>
        <path d="M4 11 H20 a4 4 0 1 0 -4 -4" />
        <path d="M4 17 H26 a4 4 0 1 1 -4 4" />
        <path d="M4 23 H14" />
      </>,
    ),
  },
  {
    title: "Zero açúcar adicionado",
    note: `${NUTRITION.addedSugar} de açúcares adicionados`,
    tone: "bg-maroon-700 text-cream-50",
    sub: "text-cream-100/70",
    icon: icon(
      <>
        <path d="M9 12 L16 8 L23 12 L23 20 L16 24 L9 20 Z" />
        <path d="M9 12 L16 16 L23 12 M16 16 V24" />
        <path d="M5 27 L27 5" />
      </>,
    ),
  },
  {
    title: "Sem conservantes",
    note: "Lista curta e limpa",
    tone: "border border-cream-50/20 bg-maroon-950/40 text-cream-50",
    sub: "text-cream-100/65",
    icon: icon(
      <>
        <path d="M16 4 L26 8 V15 C26 21 21.5 25.5 16 28 C10.5 25.5 6 21 6 15 V8 Z" />
        <path d="M11.5 16 L14.8 19.3 L20.8 12.8" />
      </>,
    ),
  },
];

const STATS = [
  { value: NUTRITION.energy, label: "Energia" },
  { value: NUTRITION.fat, label: "Gorduras" },
  { value: NUTRITION.sodium, label: "Sódio" },
];

export function Benefits() {
  return (
    <section
      id="beneficios"
      aria-labelledby="beneficios-titulo"
      className="grain relative overflow-hidden bg-maroon-900 pb-20 pt-24 text-cream-50 sm:pb-28 sm:pt-28"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div data-cursor-depth="18" className="absolute -right-40 top-20 size-[560px] bg-[radial-gradient(closest-side,rgba(217,83,15,0.25),rgba(217,83,15,0.15)_45%,transparent)]" />
        <div data-cursor-depth="-10" className="speckle absolute -left-10 bottom-10 size-[420px] opacity-40" />
      </div>

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <Reveal variant="title">
            {splitWords(
              <h2 id="beneficios-titulo" className="font-display text-[clamp(2.8rem,6vw,5.4rem)] font-black uppercase leading-[1.08]">
                Crocante, <span className="text-carrot-500">sem complicação.</span>
              </h2>
            )}
          </Reveal>
          <Reveal delay={120}>
            <p className="max-w-[16rem] text-sm text-cream-100/60 sm:pb-3 sm:text-right">
              Informações por porção de {NUTRITION.portion} (a embalagem inteira).
            </p>
          </Reveal>
        </div>

        {/* mosaico: foto com os números + quatro cartões */}
        <div className="mt-10 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-4 lg:grid-cols-4 lg:grid-rows-2">
          <Reveal className="col-span-2 lg:row-span-2">
            <Reveal variant="image" className="group relative aspect-[4/3] h-full overflow-hidden rounded-[1.8rem] ring-1 ring-cream-50/10 lg:aspect-auto lg:min-h-[460px]">
              <Image
                src="/images/real/chip-macro.webp"
                alt="Foto real em close de um chip de cenoura TRINCÔ, mostrando a textura e os temperos"
                fill
                sizes="(min-width: 1024px) 620px, 100vw"
                className="object-cover transition-[scale] duration-[1.6s] ease-out group-hover:scale-[1.05]"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-maroon-950 via-maroon-950/10 to-transparent" />
              <dl className="absolute inset-x-0 bottom-0 grid grid-cols-3 gap-4 p-5 sm:p-7">
                {STATS.map((s) => (
                  <div key={s.label} className="flex flex-col-reverse">
                    <dt className="text-sm text-cream-100/65">{s.label}</dt>
                    <dd className="font-display text-[clamp(1.7rem,3.4vw,2.6rem)] font-extrabold leading-none">
                      <CountUp value={s.value} />
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </Reveal>

          {BENEFITS.map((b, i) => (
            <Reveal key={b.title} delay={i * 90} className="h-full">
              <div
                className={`group flex h-full min-h-[11.5rem] flex-col justify-between gap-6 rounded-[1.8rem] p-5 transition-transform duration-500 ease-out hover:-translate-y-1.5 hover:-rotate-1 sm:min-h-[13rem] sm:p-6 ${b.tone}`}
              >
                <span className="transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6">{b.icon}</span>
                <div>
                  <h3 className="font-display text-[clamp(1.35rem,2.2vw,2rem)] font-black uppercase leading-[1.05]">{b.title}</h3>
                  <p className={`mt-2 text-sm leading-snug ${b.sub}`}>{b.note}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
