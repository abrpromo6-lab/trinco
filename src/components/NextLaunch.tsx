import Image from "next/image";
import { splitWords } from "@/lib/splitWords";
import { LaunchReveal } from "./LaunchReveal";
import { Reveal } from "./Reveal";

/* O que dá para ver na foto (nada além disso ainda foi definido). */
const TRAITS = ["Formato redondo", "Gergelim preto e branco", "Bem douradinho"];

/** Próximo lançamento da TRINCÔ: revelação na rolagem (com mordida interativa) e, depois, a foto real. */
export function NextLaunch() {
  return (
    <section
      id="lancamento"
      aria-labelledby="lancamento-titulo"
      className="relative z-[3] -mt-10 overflow-clip rounded-t-[2.5rem] bg-cream-100 pb-24 text-maroon-900 shadow-[0_-30px_60px_-30px_rgba(20,4,0,0.6)] sm:-mt-14 sm:rounded-t-[3.5rem] sm:pb-32"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-32 top-10 size-[560px] bg-[radial-gradient(closest-side,rgba(242,105,27,0.22),rgba(242,105,27,0.1)_45%,transparent)]" />
        <div className="speckle absolute -left-16 bottom-0 size-[380px] opacity-40" />
      </div>

      <LaunchReveal />

      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20">
        <div>
          <Reveal variant="title">
            {splitWords(
              <h3 className="font-display text-[clamp(2.4rem,5vw,4.4rem)] font-black uppercase leading-[1.12]">
                A primeira foto <span className="text-carrot-500">da novidade.</span>
              </h3>
            )}
          </Reveal>
          <Reveal delay={120}>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-maroon-800/80">
              A TRINCÔ já está preparando a próxima receita: redonda, dourada e finalizada com gergelim. Em breve, mais uma forma de trincar.
            </p>
          </Reveal>
          <Reveal delay={200}>
            <ul className="mt-8 flex flex-wrap gap-3">
              {TRAITS.map((t) => (
                <li key={t} className="rounded-full border border-maroon-900/15 bg-cream-50 px-4 py-2 text-sm font-semibold text-maroon-900">
                  {t}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={100} className="relative">
          <div className="relative mx-auto max-w-[600px] rotate-[1.5deg] transition-transform duration-700 hover:rotate-0">
            <Reveal variant="image" className="relative aspect-[1100/987] overflow-hidden rounded-[2rem] shadow-[0_40px_80px_-30px_rgba(53,12,5,0.55)] ring-1 ring-maroon-900/10">
              <Image
                src="/images/real/lancamento-biscoitos.webp"
                alt="Foto real do próximo lançamento da TRINCÔ: biscoitos redondos e dourados, com gergelim preto e branco, servidos em um prato."
                fill
                sizes="(min-width: 1024px) 600px, 92vw"
                className="object-cover"
              />
            </Reveal>
            {/* selo giratório "em breve" */}
            <div aria-hidden="true" className="absolute -left-5 -top-6 size-28 sm:-left-8 sm:-top-8 sm:size-36">
              <svg viewBox="0 0 120 120" className="size-full animate-[spin_14s_linear_infinite] motion-reduce:animate-none">
                <defs>
                  <path id="lancamento-circulo" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" />
                </defs>
                <circle cx="60" cy="60" r="58" fill="#f2691b" />
                <text fill="#350c05" fontSize="13.5" fontWeight="800" letterSpacing="3.2">
                  <textPath href="#lancamento-circulo">EM BREVE • EM BREVE • EM BREVE •</textPath>
                </text>
              </svg>
              <span className="absolute inset-0 grid place-items-center font-display text-2xl font-black uppercase text-maroon-900 sm:text-3xl">
                Novo
              </span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
