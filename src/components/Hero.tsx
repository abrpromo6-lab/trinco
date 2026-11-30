import { HeroStage } from "./HeroStage";

/**
 * Topo em formato de pôster: "A cenoura nunca foi tão" em cima, o Cenouritos no centro
 * e "CROCANTE." gigante passando atrás das pernas dele. Pouco texto, um botão e a dica de rolar.
 */
export function Hero() {
  return (
    <section
      id="topo"
      aria-labelledby="hero-titulo"
      className="grain relative isolate flex min-h-[100svh] flex-col justify-center overflow-hidden bg-maroon-900 pb-24 pt-24 text-cream-50 sm:pb-20"
    >
      {/* Luzes e textura de fundo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div
          data-cursor-depth="-14"
          className="absolute -left-40 -top-40 size-[640px] bg-[radial-gradient(closest-side,rgba(125,38,17,0.5),rgba(125,38,17,0.3)_45%,transparent)]"
        />
        <div
          data-cursor-depth="22"
          className="absolute left-1/2 top-[30%] size-[min(120vw,900px)] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(217,83,15,0.34),rgba(217,83,15,0.16)_45%,transparent)]"
        />
        <div
          data-cursor-depth="10"
          className="speckle absolute right-[4%] top-[10%] size-[520px] opacity-60"
        />
        <div
          data-cursor-depth="-8"
          className="speckle absolute -left-20 bottom-24 size-[360px] opacity-40"
        />
        {/* Faixa laranja ondulada no canto, eco do rótulo */}
        <svg
          viewBox="0 0 600 300"
          className="absolute -left-24 -top-10 w-[560px] text-carrot-500/80"
          fill="currentColor"
        >
          <path
            d="M0 0 H560 C470 30 420 70 330 92 C230 116 150 150 60 230 C38 250 18 270 0 290 Z"
            opacity="0.18"
          />
          <path
            d="M0 0 H420 C350 22 300 54 230 72 C150 92 80 128 0 196 Z"
            opacity="0.5"
          />
        </svg>
      </div>

      {/* composição empilhada e centralizada (sem buracos em nenhuma altura de tela):
          linha de cima → Cenouritos (no espaço reservado) → "CROCANTE." atrás das pernas dele */}
      <div className="relative w-full [--mw:min(88vw,50svh,520px)] [--gap:3.5rem] [--tl:clamp(1.5rem,3.6vw,3rem)] sm:[--gap:2rem] sm:[--mw:min(56vw,47svh,540px)]">
        <h1
          id="hero-titulo"
          className="pointer-events-none relative flex flex-col items-center text-center font-display font-black uppercase"
        >
          <span data-hero-line className="block">
            <span
              style={{ ["--d" as string]: "0ms" }}
              className="block h-[var(--tl)] text-[length:var(--tl)] leading-none tracking-[0.03em] text-cream-50"
            >
              A cenoura nunca foi tão
            </span>
          </span>
          {/* espaço do Cenouritos: as pernas dele descem sobre a palavra de baixo */}
          <span
            aria-hidden="true"
            className="mt-[var(--gap)] block h-[calc(var(--mw)*0.86)]"
          />
          <span data-hero-line className="block">
            <span
              style={{ ["--d" as string]: "140ms" }}
              className="relative inline-block text-[clamp(5.4rem,min(23vw,31svh),22rem)] leading-[0.9] tracking-[-0.01em] text-carrot-500"
            >
              crocante.
              <svg
                data-hero-underline
                viewBox="0 0 300 20"
                aria-hidden="true"
                preserveAspectRatio="none"
                className="absolute -bottom-[0.02em] left-[4%] h-[0.08em] w-[88%] text-cream-50/80"
              >
                <path
                  d="M3 15 Q150 -4 297 9"
                  stroke="currentColor"
                  strokeWidth="7"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </span>
        </h1>

        {/* Cenouritos e chips flutuando em volta */}
        <HeroStage />
      </div>

      {/* um botão e a dica de rolar */}
      <div className="absolute inset-x-0 bottom-0 z-20 mx-auto flex max-w-7xl items-end justify-center px-5 pb-6 sm:justify-between sm:px-8 sm:pb-8">
        <a
          data-hero-in
          data-magnetic
          href="#produto"
          style={{ ["--d" as string]: "420ms" }}
          className="btn-shine group inline-flex items-center justify-center gap-3 rounded-full bg-cream-50 px-7 py-3.5 text-base font-semibold text-maroon-950 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.6)] hover:bg-carrot-400"
        >
          Conheça a TRINCÔ
          <svg
            viewBox="0 0 20 20"
            aria-hidden="true"
            className="size-4 transition-transform duration-300 group-hover:translate-x-1"
          >
            <path
              d="M3 10h13M11 4l6 6-6 6"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </a>
        <a
          data-hero-in
          href="#produto"
          style={{ ["--d" as string]: "560ms" }}
          aria-label="Rolar para baixo"
          className="hidden items-center gap-3 text-xs font-bold uppercase tracking-[0.25em] text-cream-100/70 transition-colors hover:text-cream-50 sm:inline-flex"
        >
          Role
          <span
            aria-hidden="true"
            className="relative h-10 w-[2px] overflow-hidden rounded-full bg-cream-50/20"
          >
            <span className="absolute inset-x-0 top-0 h-1/2 animate-[scroll-cue_1.6s_ease-in-out_infinite] rounded-full bg-carrot-500 motion-reduce:animate-none" />
          </span>
        </a>
      </div>
    </section>
  );
}
