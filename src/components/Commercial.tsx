import { splitWords } from "@/lib/splitWords";
import { Reveal } from "./Reveal";
import { VideoPlayer } from "./VideoPlayer";

export function Commercial() {
  return (
    <section
      id="comercial"
      aria-labelledby="comercial-titulo"
      className="grain relative z-[2] -mt-10 overflow-hidden rounded-t-[2.5rem] bg-maroon-950 py-24 text-cream-50 sm:-mt-14 sm:rounded-t-[3.5rem] sm:py-32"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-1/2 h-[520px] w-[1100px] -translate-x-1/2 -translate-y-1/3 bg-[radial-gradient(closest-side,rgba(217,83,15,0.25),rgba(217,83,15,0.15)_45%,transparent)]" />
        <div className="speckle absolute right-0 top-0 size-[420px] opacity-40" />
      </div>

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal variant="title">
          {splitWords(
            <h2 id="comercial-titulo" className="text-center font-display text-[clamp(3rem,6.6vw,6rem)] font-black uppercase leading-[1.12]">
              Veja a TRINCÔ <span className="text-carrot-500">em movimento.</span>
            </h2>
          )}
        </Reveal>

        <Reveal delay={150} className="mx-auto mt-14 max-w-6xl">
          <VideoPlayer />
        </Reveal>
      </div>
    </section>
  );
}
