import Image from "next/image";
import { splitWords } from "@/lib/splitWords";
import { Reveal } from "./Reveal";

const ATTRIBUTES = ["Textura crocante", "Assado na air fryer", "Proposta inovadora", "Apelo gastronômico"];

export function ProductSection() {
  return (
    <section id="produto" aria-labelledby="produto-titulo" className="relative bg-cream-100 py-24 text-maroon-900 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid items-end gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
          <Reveal variant="title">
            {splitWords(
              <h2
                id="produto-titulo"
                className="font-display text-[clamp(3rem,6.6vw,6rem)] font-black uppercase leading-[1.12]"
              >
                Chips de cenoura com identidade própria.
              </h2>
            )}
          </Reveal>
          <Reveal delay={120}>
            <p className="max-w-md text-lg leading-relaxed text-maroon-800/80">
              A TRINCÔ transforma um ingrediente simples em uma experiência surpreendente: formato marcante, visual apetitoso e
              crocância em cada porção.
            </p>
          </Reveal>
        </div>

        <Reveal variant="image" className="relative mt-14 aspect-[4/3] overflow-hidden rounded-[2rem] bg-maroon-900 sm:aspect-[2/1] xl:aspect-[1000/360]">
            <Image
              src="/images/chips-rotulo.webp"
              alt="Chips de cenoura TRINCÔ em formato triangular, dourados e temperados, ao lado de rodelas de cenoura fresca"
              fill
              sizes="(min-width: 1280px) 1200px, 100vw"
              className="object-cover transition-[scale] duration-[1.6s] ease-out hover:scale-[1.03]"
            />
        </Reveal>

        <ul className="mt-10 grid grid-cols-2 gap-y-6 border-t border-maroon-900/15 pt-8 lg:grid-cols-4">
          {ATTRIBUTES.map((a, i) => (
            <Reveal as="li" key={a} delay={i * 80} className="font-display text-2xl font-extrabold uppercase sm:text-3xl">
              {a}
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
