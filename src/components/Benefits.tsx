import Image from "next/image";
import { NUTRITION } from "@/lib/site";
import { Reveal } from "./Reveal";

const BENEFITS = [
  { title: "Ingredientes naturais", note: "Cenoura e temperos" },
  { title: "Assado na air fryer", note: "Sem fritura por imersão" },
  { title: "Fonte de fibras", note: `${NUTRITION.fiber} por porção` },
  { title: "Sem conservantes", note: "Lista curta e limpa" },
];

const STATS = [
  { value: NUTRITION.energy, label: "Energia" },
  { value: NUTRITION.fiber, label: "Fibras" },
  { value: NUTRITION.sodium, label: "Sódio" },
];

export function Benefits() {
  return (
    <section
      id="beneficios"
      aria-labelledby="beneficios-titulo"
      className="grain relative overflow-hidden bg-maroon-900 pb-28 pt-32 text-cream-50 sm:pb-36 sm:pt-40"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-40 top-20 size-[560px] rounded-full bg-carrot-600/25 blur-[130px]" />
        <div className="speckle absolute -left-10 bottom-10 size-[420px] opacity-40" />
      </div>

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <h2 id="beneficios-titulo" className="font-display text-[clamp(3rem,6.6vw,6rem)] font-black uppercase leading-[1.12]">
            Crocante, <span className="text-carrot-500">sem complicação.</span>
          </h2>
        </Reveal>

        <div className="mt-16 grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <Reveal className="relative">
            <div className="relative aspect-[4/4.2] overflow-hidden rounded-[2rem] ring-1 ring-cream-50/10">
              <Image
                src="/images/real/chip-macro.webp"
                alt="Foto real em close de um chip de cenoura TRINCÔ, mostrando a textura e os temperos"
                fill
                sizes="(min-width: 1024px) 500px, 100vw"
                className="object-cover"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-maroon-950 via-maroon-950/10 to-transparent" />
              <dl className="absolute inset-x-0 bottom-0 grid grid-cols-3 gap-4 p-6 sm:p-8">
                {STATS.map((s) => (
                  <div key={s.label} className="flex flex-col-reverse">
                    <dt className="text-sm text-cream-100/65">{s.label}</dt>
                    <dd className="font-display text-3xl font-extrabold">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="mt-3 text-sm text-cream-100/50">Por porção de {NUTRITION.portion}.</p>
          </Reveal>

          <ul className="flex flex-col justify-center">
            {BENEFITS.map((b, i) => (
              <Reveal
                as="li"
                key={b.title}
                delay={i * 90}
                className="border-b border-cream-50/12 py-6 first:pt-0"
              >
                <h3 className="font-display text-[clamp(2rem,4vw,3.4rem)] font-black uppercase leading-[1.12]">{b.title}</h3>
                <p className="mt-2 text-cream-100/60">{b.note}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
