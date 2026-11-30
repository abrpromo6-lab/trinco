"use client";

/**
 * Player do comercial.
 * Capa: pote 3D (imagem) com chips reais flutuando, chamada "Comercial oficial" e botão de play com anel girando.
 * Ao clicar, toca o vídeo local (ou o YouTube, se configurado); no celular entra em tela cheia.
 * O vídeo só toca quando a pessoa clica.
 */
import { useEffect, useRef, useState } from "react";
import { COMMERCIAL } from "@/lib/site";
import { Chip, type ChipKind } from "./Chip";
import { Logo } from "./Logo";
import { POT_STILL } from "./Pot3D";

type State = "idle" | "playing" | "ended" | "unavailable";

type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };
type FsVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

const fullscreenEl = () => document.fullscreenElement ?? (document as FsDoc).webkitFullscreenElement ?? null;

function enterFullscreen(el: FsEl, video?: FsVideo | null) {
  if (el.requestFullscreen) {
    return el
      .requestFullscreen()
      .then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.("landscape").catch(() => {}))
      .catch(() => {});
  }
  if (el.webkitRequestFullscreen) return el.webkitRequestFullscreen();
  video?.webkitEnterFullscreen?.();
}

function exitFullscreen() {
  if (!fullscreenEl()) return;
  if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
  else (document as FsDoc).webkitExitFullscreen?.();
}

/* Chips da capa: dois ao fundo (desfocados) e três na frente. */
const COVER_CHIPS: { kind: ChipKind; cls: string; r: number; blur: number; dim: number; d: string }[] = [
  { kind: "lateral", cls: "left-[50%] top-[8%] w-[11%]", r: 22, blur: 2.5, dim: 0.7, d: "-1s" },
  { kind: "diagonal", cls: "left-[88%] top-[12%] w-[9%]", r: -58, blur: 2, dim: 0.75, d: "-3s" },
  { kind: "frontal", cls: "left-[52%] top-[66%] w-[13%]", r: 168, blur: 0, dim: 1, d: "-2s" },
  { kind: "inclinado", cls: "left-[86%] top-[60%] w-[15%]", r: -132, blur: 0, dim: 1, d: "-4s" },
  { kind: "quebrado", cls: "left-[93%] top-[86%] w-[19%]", r: 210, blur: 3, dim: 1, d: "-5s" },
];

export function VideoPlayer() {
  const [state, setState] = useState<State>("idle");
  const [isFull, setIsFull] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const useYouTube = COMMERCIAL.youtubeId.trim().length > 0;

  useEffect(() => {
    const sync = () => setIsFull(!!fullscreenEl());
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);

  const playing = state === "playing";

  const start = () => {
    setState("playing");
    if (useYouTube) return;
    requestAnimationFrame(() => {
      const v = videoRef.current;
      if (!v) return;
      v.currentTime = 0;
      v.play().catch(() => {
        /* a pessoa ainda pode usar os controles nativos */
      });
      // no celular, o comercial abre em tela cheia
      if (window.matchMedia("(pointer: coarse)").matches && window.innerWidth < 900 && boxRef.current) enterFullscreen(boxRef.current, v);
    });
  };

  return (
    <div
      ref={boxRef}
      className={`group/player relative w-full ${playing ? "aspect-video" : "aspect-[4/5] sm:aspect-video"} overflow-hidden bg-maroon-950 ring-1 ring-cream-50/10 ${
        isFull ? "rounded-none" : "rounded-[1.75rem] shadow-[0_60px_120px_-40px_rgba(0,0,0,0.9)]"
      }`}
    >
      {playing && useYouTube && (
        <iframe
          className="absolute inset-0 size-full"
          src={`https://www.youtube-nocookie.com/embed/${COMMERCIAL.youtubeId}?autoplay=1&rel=0&modestbranding=1`}
          title="Comercial TRINCÔ"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      )}

      {playing && !useYouTube && (
        <>
          <video
            ref={videoRef}
            className="absolute inset-0 size-full bg-black object-contain"
            src={COMMERCIAL.src}
            controls
            controlsList="nodownload noremoteplayback"
            disablePictureInPicture
            playsInline
            preload="auto"
            onEnded={() => {
              exitFullscreen();
              setState("ended");
            }}
            onError={() => setState("unavailable")}
          >
            Seu navegador não suporta vídeo HTML5.
          </video>
          <button
            type="button"
            onClick={() => (isFull ? exitFullscreen() : boxRef.current && enterFullscreen(boxRef.current, videoRef.current))}
            className="absolute right-3 top-3 z-10 inline-flex items-center gap-2 rounded-full bg-maroon-950/70 px-3.5 py-2 text-xs font-semibold text-cream-50 opacity-0 backdrop-blur transition-opacity duration-300 focus-visible:opacity-100 group-hover/player:opacity-100 sm:right-5 sm:top-5"
            aria-label={isFull ? "Sair da tela cheia" : "Assistir em tela cheia"}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {isFull ? <path d="M8 3v5H3M12 3v5h5M8 17v-5H3M12 17v-5h5" /> : <path d="M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5" />}
            </svg>
            {isFull ? "Sair" : "Tela cheia"}
          </button>
        </>
      )}

      {!playing && (
        <div className="absolute inset-0">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(120%_90%_at_72%_55%,#7d2611_0%,#4a1208_38%,#230702_75%)]" />
          <div aria-hidden="true" className="speckle absolute right-[6%] top-1/2 size-[70%] -translate-y-1/2 opacity-40" />
          <div aria-hidden="true" className="absolute left-[62%] top-[58%] size-[58%] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgba(242,105,27,0.35),rgba(242,105,27,0.21)_45%,transparent)]" />

          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[64%] sm:inset-y-0 sm:left-auto sm:right-0 sm:h-auto sm:w-[64%]">
            {COVER_CHIPS.slice(0, 2).map((c, i) => (
              <Chip
                key={`b${i}`}
                kind={c.kind}
                shadow={false}
                className={`animate-float-slow absolute -translate-x-1/2 ${c.cls}`}
                style={{ ["--r" as string]: `${c.r}deg`, animationDelay: c.d, filter: `blur(${c.blur}px) brightness(${c.dim})` }}
              />
            ))}
            {/* eslint-disable-next-line @next/next/no-img-element -- imagem estática do pote 3D */}
            <img
              src={POT_STILL.src}
              width={POT_STILL.w}
              height={POT_STILL.h}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute left-[56%] top-[52%] w-[72%] max-w-none -translate-x-1/2 -translate-y-1/2 -rotate-[4deg] drop-shadow-[0_40px_50px_rgba(20,4,0,0.55)] transition-transform duration-[1.4s] ease-out group-hover/player:-rotate-[2deg] group-hover/player:scale-[1.03] max-sm:left-1/2 max-sm:top-[54%] max-sm:w-[96%]"
            />
            {COVER_CHIPS.slice(2).map((c, i) => (
              <Chip
                key={`f${i}`}
                kind={c.kind}
                className={`animate-float absolute -translate-x-1/2 ${c.cls} ${i === 2 ? "max-sm:hidden" : ""}`}
                style={{ ["--r" as string]: `${c.r}deg`, animationDelay: c.d, filter: c.blur ? `blur(${c.blur}px)` : undefined }}
              />
            ))}
          </div>

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-maroon-950 via-maroon-950/30 to-transparent sm:bg-gradient-to-r sm:from-maroon-950/90 sm:via-maroon-950/20"
          />

          <div className="absolute inset-0 flex flex-col justify-between p-6 sm:right-auto sm:w-[46%] sm:p-10 lg:p-14">
            <div className="text-lg sm:text-2xl lg:text-3xl">
              <Logo />
            </div>
            <div>
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.28em] text-carrot-300 sm:text-xs">Comercial oficial</p>
              <p className="mt-2 font-display text-[2.1rem] font-black uppercase leading-[1.02] text-cream-50 sm:text-[clamp(1.5rem,4.4vw,4.2rem)]">
                A cenoura nunca foi <span className="text-carrot-500">tão crocante.</span>
              </p>
              <div className="mt-7 flex items-center gap-12 pl-5 sm:mt-10 sm:gap-14">
                {state === "unavailable" ? (
                  <p role="status" className="font-display text-2xl font-black uppercase text-cream-50 sm:text-4xl">
                    Em breve
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={start}
                    className="group/play relative grid size-14 shrink-0 place-items-center rounded-full bg-carrot-500 text-maroon-950 shadow-[0_20px_60px_-10px_rgba(242,105,27,0.8)] transition-[transform,background-color] duration-300 hover:scale-105 hover:bg-carrot-400 active:scale-95 sm:size-20 lg:size-24"
                    aria-label={state === "ended" ? "Assistir o comercial de novo" : "Reproduzir o comercial da TRINCÔ"}
                  >
                    <svg viewBox="0 0 100 100" aria-hidden="true" className="play-ring pointer-events-none absolute -inset-[34%] size-[168%] text-cream-50/70">
                      <defs>
                        <path id="play-ring-path" d="M50 50 m-41 0 a41 41 0 1 1 82 0 a41 41 0 1 1 -82 0" />
                      </defs>
                      <text fontSize="8.4" letterSpacing="2.6" fill="currentColor" fontWeight="600">
                        <textPath href="#play-ring-path">ASSISTA AO COMERCIAL · TRINCÔ · </textPath>
                      </text>
                    </svg>
                    <span aria-hidden="true" className="absolute inset-0 rounded-full ring-2 ring-carrot-400/60 [animation:play-pulse_2.4s_ease-out_infinite]" />
                    {state === "ended" ? (
                      <svg viewBox="0 0 24 24" aria-hidden="true" className="relative size-6 sm:size-8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" aria-hidden="true" className="relative ml-1 size-6 sm:size-9">
                        <path d="M6 3.5 L20 12 L6 20.5 Z" fill="currentColor" />
                      </svg>
                    )}
                  </button>
                )}
                <p className="text-sm leading-snug text-cream-100/70">
                  {state === "ended" ? "Assistir de novo" : "Assista com som"}
                  <span className="block text-cream-100/45">0:27</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
