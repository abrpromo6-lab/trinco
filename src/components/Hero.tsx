import { Chip } from "./Chip";
import { Pot3D } from "./Pot3D";
import { NUTRITION } from "@/lib/site";

const FLOATING_CHIPS = [
  { cls: "left-[-2%] top-[30%] w-[18%]", r: "-18deg", delay: "0s", anim: "animate-float" },
  { cls: "right-[0%] top-[6%] w-[14%]", r: "24deg", delay: "-2s", anim: "animate-float-slow" },
  { cls: "right-[-6%] bottom-[24%] w-[20%]", r: "152deg", delay: "-4s", anim: "animate-float" },
  { cls: "left-[4%] bottom-[2%] w-[15%]", r: "198deg", delay: "-1s", anim: "animate-float-slow" },
  { cls: "left-[10%] top-[2%] w-[10%] blur-[1.5px] opacity-80", r: "40deg", delay: "-3s", anim: "animate-float" },
];

export function Hero() {
  return (
    <section
      id="topo"
      aria-labelledby="hero-titulo"
      className="grain relative overflow-hidden bg-maroon-900 pb-20 pt-28 text-cream-50 sm:pt-32 lg:pb-24 lg:pt-32"
    >
      {/* Luzes e textura de fundo */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-40 size-[640px] rounded-full bg-maroon-600/50 blur-[120px]" />
        <div className="absolute right-[-10%] top-[18%] size-[720px] rounded-full bg-carrot-600/30 blur-[140px]" />
        <div className="speckle absolute right-[4%] top-[10%] size-[520px] opacity-60" />
        <div className="speckle absolute -left-20 bottom-24 size-[360px] opacity-40" />
        {/* Faixa laranja ondulada no canto, eco do rótulo */}
        <svg viewBox="0 0 600 300" className="absolute -left-24 -top-10 w-[560px] text-carrot-500/80" fill="currentColor">
          <path d="M0 0 H560 C470 30 420 70 330 92 C230 116 150 150 60 230 C38 250 18 270 0 290 Z" opacity="0.18" />
          <path d="M0 0 H420 C350 22 300 54 230 72 C150 92 80 128 0 196 Z" opacity="0.5" />
        </svg>
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
        {/* Texto */}
        <div className="relative z-10 max-w-2xl">
          <h1
            id="hero-titulo"
            className="font-display text-[clamp(3.8rem,9.6vw,8.6rem)] font-black uppercase leading-[1.1] tracking-[-0.01em]"
          >
            <span className="block">A cenoura</span>
            <span className="block">nunca foi</span>
            <span className="block">
              tão <span className="relative inline-block text-carrot-500">
                crocante.
                <svg
                  viewBox="0 0 300 20"
                  aria-hidden="true"
                  preserveAspectRatio="none"
                  className="absolute -bottom-[0.14em] left-0 h-[0.16em] w-full text-carrot-400"
                >
                  <path d="M3 15 Q150 -4 297 9" stroke="currentColor" strokeWidth="7" fill="none" strokeLinecap="round" />
                </svg>
              </span>
            </span>
          </h1>

          <p className="mt-8 max-w-md text-lg leading-relaxed text-cream-100/80">
            Uma nova forma de experimentar a cenoura: sabor, textura e personalidade em cada pedaço.
          </p>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <a
              href="#produto"
              className="group inline-flex items-center justify-center gap-3 rounded-full bg-carrot-500 px-8 py-4 text-base font-semibold text-maroon-950 shadow-[0_18px_40px_-14px_rgba(242,105,27,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-carrot-400"
            >
              Conheça a TRINCÔ
              <svg viewBox="0 0 20 20" aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:translate-x-1">
                <path d="M3 10h13M11 4l6 6-6 6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
            <a
              href="#comercial"
              className="group inline-flex items-center justify-center gap-3 rounded-full border border-cream-50/25 px-7 py-4 text-base font-semibold text-cream-50 transition-colors duration-300 hover:border-cream-50/60 hover:bg-cream-50/5"
            >
              <span className="grid size-7 place-items-center rounded-full bg-cream-50 text-maroon-900 transition-transform duration-300 group-hover:scale-110">
                <svg viewBox="0 0 12 12" aria-hidden="true" className="ml-0.5 size-2.5">
                  <path d="M2 1 L11 6 L2 11 Z" fill="currentColor" />
                </svg>
              </span>
              Assista ao comercial
            </a>
          </div>

          <dl className="mt-14 flex max-w-lg gap-10 border-t border-cream-50/15 pt-6">
            {[
              { v: NUTRITION.netWeight, l: "peso líquido" },
              { v: NUTRITION.fiber, l: "de fibras por porção" },
            ].map((s) => (
              <div key={s.l} className="flex flex-col-reverse">
                <dt className="mt-1 text-sm text-cream-100/60">{s.l}</dt>
                <dd className="font-display text-4xl font-extrabold text-cream-50">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* O pote completo como protagonista */}
        <div className="relative mx-auto w-full max-w-[520px] lg:max-w-none">
          <div className="relative mx-auto aspect-[1/1.06] w-full max-w-[560px]">
            <div aria-hidden="true" className="absolute inset-x-[8%] bottom-[6%] top-[16%] rounded-full bg-carrot-500/35 blur-[80px]" />

            <div className="animate-float-slow absolute inset-x-[-2%] bottom-[4%] top-[6%]" style={{ ["--r" as string]: "-2deg" }}>
              <Pot3D
                mode="idle"
                eager
                alt="Pote transparente TRINCÔ cheio de chips de cenoura, com o rótulo oficial na tampa."
                className="size-full"
              />
            </div>

            {FLOATING_CHIPS.map((c, i) => (
              <Chip
                key={i}
                className={`absolute ${c.cls} ${c.anim}`}
                style={{ ["--r" as string]: c.r, transform: `rotate(${c.r})`, animationDelay: c.delay }}
              />
            ))}
          </div>
        </div>
      </div>

    </section>
  );
}
