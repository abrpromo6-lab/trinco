import { splitWords } from "@/lib/splitWords";
import { Reveal } from "./Reveal";

export function Story() {
  return (
    <section id="historia" aria-labelledby="historia-titulo" className="relative overflow-hidden bg-cream-200 py-24 text-maroon-900 sm:py-32">
      {/* Marca d'água */}
      <p
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[0.2em] right-[-0.04em] select-none font-logo text-[clamp(7rem,22vw,20rem)] font-black leading-none text-maroon-900/[0.05] -skew-x-[8deg] [font-variation-settings:'wdth'_118]"
      >
        TRINCÔ
      </p>

      <div className="relative mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:gap-20">
        <Reveal variant="title">
          {splitWords(
            <h2 id="historia-titulo" className="font-display text-[clamp(3rem,6.6vw,6rem)] font-black uppercase leading-[1.12]">
              Um projeto acadêmico que virou marca.
            </h2>
          )}
        </Reveal>
        <Reveal delay={120}>
          <p className="max-w-md text-lg leading-relaxed text-maroon-800/80">
            A TRINCÔ nasceu no curso de Nutrição, unindo criatividade, desenvolvimento de alimentos e apresentação de produto.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
