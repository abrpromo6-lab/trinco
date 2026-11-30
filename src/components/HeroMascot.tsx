"use client";

/**
 * Cenouritos no topo do site: a arte original (sorrindo), com as pupilas redesenhadas em SVG
 * para acompanhar o mouse ou o dedo. Também respira, pisca e inclina de leve na direção do olhar.
 * Quando ninguém mexe por um tempo, ele olha em volta sozinho. Um balão de fala se apresenta;
 * ao clicar/tocar nele, ele dá um pulinho e diz outra coisa.
 */
import { useEffect, useRef, useState } from "react";
import { SKIN } from "@/lib/cenouritosRig";
import { playSfx } from "@/lib/sfx";

const LINES = [
  "Oi! Eu sou o Cenouritos.",
  "Bora trincar?",
  "Crocante demais, né?",
  "Psiu… desce aí!",
];

/* A imagem é o recorte da arte original (1122 × 1402) na caixa abaixo; o SVG usa as mesmas coordenadas. */
const VIEW = { x: 71, y: 318, w: 949, h: 1016 };
const EYES = [
  // centro do branco do olho, raios do branco, tamanho da pupila, quanto a pupila anda, contorno (para a pálpebra)
  {
    cx: 471,
    cy: 617,
    rx: 44.5,
    ry: 52.5,
    px: 27,
    py: 37,
    mx: 19,
    my: 16,
    ox: 54,
    oy: 60,
  },
  {
    cx: 700,
    cy: 578,
    rx: 39.5,
    ry: 51.5,
    px: 24,
    py: 35,
    mx: 17,
    my: 16,
    ox: 48,
    oy: 60,
  },
];
const PUPIL = "#2c1206";

export function HeroMascot() {
  const wrap = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const pupils = useRef<(SVGGElement | null)[]>([]);
  const lids = useRef<(SVGRectElement | null)[]>([]);
  const lashes = useRef<(SVGRectElement | null)[]>([]);
  const hopRef = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLParagraphElement>(null);
  const [line, setLine] = useState(0);

  const poke = () => {
    setLine((l) => (l + 1) % LINES.length);
    playSfx("jump");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    hopRef.current?.animate(
      [
        { transform: "translateY(0) scale(1, 1)" },
        { transform: "translateY(2%) scale(1.06, 0.92)", offset: 0.15 },
        { transform: "translateY(-16%) scale(0.96, 1.06)", offset: 0.5 },
        { transform: "translateY(1%) scale(1.05, 0.94)", offset: 0.82 },
        { transform: "translateY(0) scale(1, 1)" },
      ],
      { duration: 650, easing: "ease-out" },
    );
    bubble.current?.animate(
      [
        { transform: "scale(0.6) rotate(-6deg)", opacity: 0 },
        { transform: "scale(1.08) rotate(2deg)", opacity: 1, offset: 0.6 },
        { transform: "scale(1) rotate(0)", opacity: 1 },
      ],
      { duration: 420, easing: "ease-out" },
    );
  };

  useEffect(() => {
    const el = wrap.current;
    const s = svg.current;
    if (!el || !s) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let raf = 0;
    let visible = true;
    const t0 = performance.now();
    // alvo do olhar em coordenadas da tela (null = ninguém mexeu ainda)
    let target: { x: number; y: number } | null = null;
    let lastInput = -10;
    const look = EYES.map(() => ({ x: 0, y: 0 }));
    let tilt = 0;
    let nextBlink = 1.2;
    let blinkStart = -1;

    const point = (x: number, y: number) => {
      target = { x, y };
      lastInput = (performance.now() - t0) / 1000;
      kick();
    };
    const onPointer = (e: PointerEvent) => point(e.clientX, e.clientY);
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) point(t.clientX, t.clientY);
    };

    const frame = () => {
      raf = 0;
      if (!visible || document.hidden) return;
      const t = (performance.now() - t0) / 1000;
      const r = s.getBoundingClientRect();
      const k = r.width / VIEW.w; // px por unidade da arte
      const idle = t - lastInput > 3.5 || !target;
      let tiltGoal = 0;

      EYES.forEach((e, i) => {
        const ex = r.left + (e.cx - VIEW.x) * k;
        const ey = r.top + (e.cy - VIEW.y) * k;
        let gx = 0;
        let gy = 0;
        if (idle) {
          // olha em volta devagar, com pausas
          const phase = Math.floor(t / 1.8);
          const ang = Math.sin(phase * 12.9898) * 43758.5453;
          const a = (ang - Math.floor(ang)) * Math.PI * 2;
          const amt = phase % 3 === 2 ? 0 : 0.75;
          gx = Math.cos(a) * amt;
          gy = Math.sin(a) * amt * 0.7;
        } else if (target) {
          const dx = target.x - ex;
          const dy = target.y - ey;
          const d = Math.hypot(dx, dy) || 1;
          // quanto mais longe, mais a pupila vai até a borda do olho
          const f = Math.min(1, d / (r.width * 0.55));
          gx = (dx / d) * f;
          gy = (dy / d) * f;
          if (i === 0)
            tiltGoal = Math.max(-1, Math.min(1, dx / (r.width * 1.5)));
        }
        const L = look[i];
        L.x += (gx - L.x) * 0.2;
        L.y += (gy - L.y) * 0.2;
        const ox = L.x * e.mx;
        // para baixo anda menos (a bochecha fica embaixo do olho)
        const oy = L.y * (L.y > 0 ? e.my * 0.6 : e.my);
        pupils.current[i]?.setAttribute(
          "transform",
          `translate(${(e.cx + ox).toFixed(2)} ${(e.cy + oy).toFixed(2)})`,
        );
      });

      // piscadas (às vezes duplas)
      if (blinkStart < 0 && t > nextBlink) blinkStart = t;
      let lid = 0;
      if (blinkStart >= 0) {
        const p = (t - blinkStart) / 0.16;
        lid = p < 1 ? Math.sin(p * Math.PI) : 0;
        if (p >= 1) {
          blinkStart = -1;
          nextBlink =
            t + (Math.random() < 0.25 ? 0.12 : 2.2 + Math.random() * 2.8);
        }
      }
      EYES.forEach((e, i) => {
        const h = (e.oy * 2 + 8) * lid;
        lids.current[i]?.setAttribute("height", h.toFixed(1));
        lashes.current[i]?.setAttribute(
          "y",
          (e.cy - e.oy - 4 + h - 6).toFixed(1),
        );
        lashes.current[i]?.setAttribute("opacity", lid > 0.05 ? "1" : "0");
      });

      // respira e inclina de leve para o lado em que está olhando
      if (!reduced && body.current) {
        tilt += (tiltGoal * 4 - tilt) * 0.08;
        const breath = Math.sin(t * 2.4);
        body.current.style.transform = `rotate(${tilt.toFixed(2)}deg) scale(${(1 - breath * 0.006).toFixed(4)}, ${(1 + breath * 0.012).toFixed(4)})`;
      }
      raf = requestAnimationFrame(frame);
    };
    function kick() {
      if (!raf && visible && !document.hidden)
        raf = requestAnimationFrame(frame);
    }

    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      kick();
    });
    io.observe(el);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    document.addEventListener("visibilitychange", kick);
    kick();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
      document.removeEventListener("visibilitychange", kick);
    };
  }, []);

  return (
    <div ref={wrap} className="relative w-full">
      {/* balão de fala (o nome dele, e outras frases a cada toque) */}
      <div
        data-hero-in
        style={{ ["--d" as string]: "700ms" }}
        className="absolute -top-[10%] left-[14%] z-[2] sm:top-[2%] sm:left-[66%]"
      >
        <p
          ref={bubble}
          aria-live="polite"
          className="relative origin-bottom-left whitespace-nowrap rounded-[1.4rem] bg-cream-50 px-4 py-2.5 font-display text-[clamp(1.05rem,2.2vw,1.6rem)] font-black uppercase leading-none text-maroon-900 shadow-[0_14px_30px_-12px_rgba(0,0,0,0.6)]"
        >
          {LINES[line]}
          <svg
            viewBox="0 0 30 24"
            aria-hidden="true"
            className="absolute -bottom-[18px] left-5 w-7 text-cream-50"
            fill="currentColor"
          >
            <path d="M2 0 H26 L4 24 Z" />
          </svg>
        </p>
      </div>
      <div
        ref={hopRef}
        className="relative w-full"
        style={{ transformOrigin: "50% 100%" }}
      >
        <button
          type="button"
          onClick={poke}
          aria-label="Cenouritos: toque para ele pular"
          className="relative block w-full cursor-pointer rounded-[40%] outline-offset-4"
        >
          <div
            ref={body}
            className="relative w-full"
            style={{ transformOrigin: "50% 92%" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- recorte transparente com os olhos animados por cima */}
            <img
              src="/images/real/cenouritos-olhar.webp"
              alt="Cenouritos, o mascote da TRINCÔ: um chip de cenoura sorridente, de braços e pernas finos, fazendo sinal de positivo."
              width={720}
              height={771}
              draggable={false}
              fetchPriority="high"
              className="relative h-auto w-full select-none drop-shadow-[0_24px_28px_rgba(20,4,0,0.45)]"
            />
            <svg
              ref={svg}
              viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
              aria-hidden="true"
              focusable="false"
              className="pointer-events-none absolute inset-0 size-full"
            >
              <defs>
                {EYES.map((e, i) => (
                  <clipPath key={i} id={`hm-eye${i}`}>
                    <ellipse cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} />
                  </clipPath>
                ))}
                {EYES.map((e, i) => (
                  <clipPath key={`o${i}`} id={`hm-lid${i}`}>
                    <ellipse cx={e.cx} cy={e.cy} rx={e.ox} ry={e.oy} />
                  </clipPath>
                ))}
              </defs>
              {EYES.map((e, i) => (
                <g key={i}>
                  <g clipPath={`url(#hm-eye${i})`}>
                    <g
                      ref={(n) => {
                        pupils.current[i] = n;
                      }}
                      transform={`translate(${e.cx} ${e.cy})`}
                    >
                      <ellipse rx={e.px} ry={e.py} fill={PUPIL} />
                      <ellipse
                        cx={-e.px * 0.36}
                        cy={-e.py * 0.4}
                        rx={e.px * 0.36}
                        ry={e.px * 0.4}
                        fill="#fff"
                      />
                      <circle
                        cx={e.px * 0.35}
                        cy={e.py * 0.35}
                        r={e.px * 0.14}
                        fill="#fff"
                        opacity="0.8"
                      />
                    </g>
                  </g>
                  <g clipPath={`url(#hm-lid${i})`}>
                    <rect
                      ref={(n) => {
                        lids.current[i] = n;
                      }}
                      x={e.cx - e.ox - 4}
                      y={e.cy - e.oy - 4}
                      width={e.ox * 2 + 8}
                      height="0"
                      fill={SKIN}
                    />
                    <rect
                      ref={(n) => {
                        lashes.current[i] = n;
                      }}
                      x={e.cx - e.ox - 4}
                      y={e.cy - e.oy}
                      width={e.ox * 2 + 8}
                      height="10"
                      rx="4"
                      fill="#3a1606"
                      opacity="0"
                    />
                  </g>
                </g>
              ))}
            </svg>
          </div>
        </button>
      </div>
    </div>
  );
}
