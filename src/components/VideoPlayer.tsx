"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { COMMERCIAL } from "@/lib/site";
import { Logo } from "./Logo";

type State = "idle" | "playing" | "unavailable";

/** Player do comercial: capa elegante; ao clicar, carrega o vídeo local ou o YouTube. */
export function VideoPlayer() {
  const [state, setState] = useState<State>("idle");
  const videoRef = useRef<HTMLVideoElement>(null);
  const useYouTube = COMMERCIAL.youtubeId.trim().length > 0;

  const start = () => {
    setState("playing");
    if (!useYouTube) {
      requestAnimationFrame(() => {
        videoRef.current?.play().catch(() => {
          /* o usuário ainda pode usar os controles nativos */
        });
      });
    }
  };

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-[1.75rem] bg-maroon-950 shadow-[0_60px_120px_-40px_rgba(0,0,0,0.9)] ring-1 ring-cream-50/10">
      {state === "playing" && useYouTube && (
        <iframe
          className="absolute inset-0 size-full"
          src={`https://www.youtube-nocookie.com/embed/${COMMERCIAL.youtubeId}?autoplay=1&rel=0&modestbranding=1`}
          title="Comercial TRINCÔ"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      )}

      {state === "playing" && !useYouTube && (
        <video
          ref={videoRef}
          className="absolute inset-0 size-full bg-black object-contain"
          src={COMMERCIAL.src}
          poster={COMMERCIAL.poster}
          controls
          playsInline
          preload="metadata"
          onError={() => setState("unavailable")}
        >
          Seu navegador não suporta vídeo HTML5.
        </video>
      )}

      {state !== "playing" && (
        <>
          <Image src={COMMERCIAL.poster} alt="" fill sizes="(min-width: 1280px) 1200px, 100vw" className="object-cover" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-maroon-950/85 via-maroon-950/35 to-maroon-950/10" />

          <div className="absolute left-4 top-4 text-lg sm:left-8 sm:top-8 sm:text-2xl">
            <Logo />
          </div>
          <div className="absolute inset-0 grid place-items-center sm:right-[36%]">
            {state === "idle" ? (
              <button
                type="button"
                onClick={start}
                className="group relative grid size-16 place-items-center rounded-full bg-carrot-500 text-maroon-950 shadow-[0_20px_60px_-10px_rgba(242,105,27,0.8)] transition-transform duration-300 hover:scale-110 sm:size-24 lg:size-28"
                aria-label="Reproduzir o comercial da TRINCÔ"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="relative ml-1 size-7 sm:size-9">
                  <path d="M6 3.5 L20 12 L6 20.5 Z" fill="currentColor" />
                </svg>
              </button>
            ) : (
              <p role="status" className="font-display text-4xl font-black uppercase text-cream-50">
                Em breve
              </p>
            )}
          </div>

        </>
      )}
    </div>
  );
}
