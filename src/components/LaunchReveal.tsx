"use client";

/**
 * Revelação do próximo lançamento (controlada pela rolagem, GSAP + ScrollTrigger):
 *   1. suspense: tudo escuro, o biscoito é só uma silhueta girando sob um holofote ("Psiu…");
 *   2. revelação: flash, a luz acende, o biscoito (recorte da foto real, com espessura em 3D) gira como moeda
 *      e explodem sementes de gergelim; o fundo clareia e entra o título;
 *   3. "dá uma trincada": cada clique/toque arranca uma mordida (marca de dentes), com migalhas e um "CROC!".
 *      Quando o biscoito acaba, vem outro.
 * Com "reduzir movimento" a cena aparece já revelada, sem fixar a rolagem (a mordida continua funcionando).
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { playSfx } from "@/lib/sfx";
import { useLiteMode } from "@/lib/useLiteMode";
import { useReducedMotion } from "@/lib/useReducedMotion";

const IMG = "/images/real/lancamento-biscoito.webp";
const EDGE_LAYERS = 10;
const THICK = 14; // espessura em px

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const SEEDS = (() => {
  const rand = seeded(808);
  return Array.from({ length: 30 }, (_, i) => ({
    a: (i / 30) * Math.PI * 2 + rand() * 0.4,
    d: 0.22 + rand() * 0.32,
    rot: (rand() - 0.5) * 900,
    dark: i % 3 !== 0,
    s: 0.7 + rand() * 0.7,
    lite: i % 2 === 1,
  }));
})();

type Bite = { a: number; d: number };
const SOUNDS = ["CROC!", "TRINC!", "CRAU!", "CROC!"];
const MAX_BITES = 7;

/** Máscara das mordidas (furos com marca de dentes), em % da caixa do biscoito. */
function biteMask(bites: Bite[], mirror: boolean) {
  const holes: string[] = [];
  bites.forEach(({ a, d }) => {
    const ax = mirror ? Math.PI - a : a;
    const cx = 50 + Math.cos(ax) * d * 100;
    const cy = 50 + Math.sin(ax) * d * 100;
    holes.push(`radial-gradient(ellipse 17% 17% at ${cx.toFixed(2)}% ${cy.toFixed(2)}%, transparent 97%, #000 100%)`);
    // dentinhos: círculos menores na borda de dentro da mordida
    for (let k = -2; k <= 2; k++) {
      const t = ax + Math.PI + k * 0.33;
      const tx = cx + Math.cos(t) * 14.5;
      const ty = cy + Math.sin(t) * 14.5;
      holes.push(`radial-gradient(ellipse 4.2% 4.2% at ${tx.toFixed(2)}% ${ty.toFixed(2)}%, transparent 96%, #000 100%)`);
    }
  });
  return holes;
}

export function LaunchReveal() {
  const reduced = useReducedMotion();
  const animated = !reduced;
  const lite = useLiteMode();
  const root = useRef<HTMLDivElement>(null);
  const coinRef = useRef<HTMLButtonElement>(null);
  const crumbsRef = useRef<HTMLDivElement>(null);
  const revealed = useRef(!animated);
  const [bites, setBites] = useState<Bite[]>([]);
  const bitesRef = useRef<Bite[]>([]);
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);

  /* ───── revelação na rolagem ───── */
  useEffect(() => {
    if (!animated || !root.current) {
      revealed.current = true;
      return;
    }
    revealed.current = false;
    let ctx: { revert: () => void } | undefined;
    let cancelled = false;
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled || !root.current) return;
      gsap.registerPlugin(ScrollTrigger);
      ctx = gsap.context(() => {
        const q = gsap.utils.selector(root);
        const stage = q("[data-stage]")[0] as HTMLElement;
        const W = () => stage.clientWidth;
        const H = () => stage.clientHeight;
        const wide = () => W() >= 1024;
        const dark = q("[data-dark]");
        const spot = q("[data-spot]");
        const flash = q("[data-flash]");
        const word = q("[data-word]");
        const psiu = q("[data-psiu]");
        const coin = q("[data-coin]");
        const flip = q("[data-flip]");
        const shadow = q("[data-silhouette]");
        const seeds = q("[data-seed]");
        const title = q("[data-title]");
        const hint = q("[data-hint]");

        gsap.set(dark, { opacity: 1 });
        gsap.set(spot, { opacity: 0.25, rotation: -14, transformOrigin: "50% 0%" });
        gsap.set(flash, { opacity: 0 });
        gsap.set(word, { xPercent: -50, yPercent: -50, opacity: 0.6, scale: 1.1 });
        gsap.set(psiu, { opacity: 0, y: 30 });
        gsap.set(coin, { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 0.55 });
        gsap.set(flip, { rotationY: -35, rotation: -8 });
        gsap.set(shadow, { opacity: 1 });
        gsap.set(seeds, { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 0, opacity: 1 });
        gsap.set(title, { opacity: 0, y: 50 });
        gsap.set(hint, { opacity: 0, y: 20 });

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 1, invalidateOnRefresh: true },
          onUpdate: () => {
            revealed.current = tl.time() > 4.7;
          },
        });
        // 1. suspense
        tl.to(psiu, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, 0.3)
          .to(flip, { rotationY: 35, rotation: 6, duration: 3, ease: "sine.inOut" }, 0)
          .to(coin, { scale: 0.68, duration: 3, ease: "sine.inOut" }, 0)
          .to(spot, { rotation: 10, duration: 2.6, ease: "sine.inOut" }, 0)
          .to(word, { scale: 1, duration: 3.5 }, 0)
          // antecipação: tremidinha e a luz se fecha nele
          .to(psiu, { opacity: 0, y: -30, duration: 0.5, ease: "power2.in" }, 3.1)
          .to(spot, { rotation: 0, opacity: 1, duration: 0.5, ease: "power2.out" }, 3.1)
          .to(coin, { keyframes: { x: [0, -6, 6, -4, 3, 0] }, duration: 0.5 }, 3.2)
          // 2. revelação
          .to(flash, { opacity: 0.85, duration: 0.12 }, 3.7)
          .to(flash, { opacity: 0, duration: 0.8 }, 3.82)
          .to(shadow, { opacity: 0, duration: 0.3 }, 3.7)
          .to(flip, { rotationY: 35 + 360, rotation: 0, duration: 1.1, ease: "power3.out" }, 3.7)
          .to(coin, { scale: 1, duration: 1.1, ease: "back.out(1.6)" }, 3.7)
          .to(dark, { opacity: 0, duration: 1.4, ease: "power1.inOut" }, 4.1)
          .to(spot, { opacity: 0, duration: 1, ease: "power1.in" }, 4.3)
          .to(word, { opacity: 0.14, duration: 1.4 }, 4.1)
          // fica de frente (pronto para a mordida) e vai para o lado do título
          .to(flip, { rotationY: 360, duration: 0.8, ease: "sine.inOut" }, 4.8)
          .to(coin, { x: () => (wide() ? W() * 0.2 : 0), y: () => (wide() ? 0 : -H() * 0.13), scale: () => (wide() ? 1 : 0.86), duration: 1.2, ease: "power2.inOut" }, 4.9)
          .to(title, { opacity: 1, y: 0, duration: 1, ease: "power3.out" }, 5.4)
          .to(hint, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, 6.0)
          .to({}, { duration: 2 }, 7);
        // sementes de gergelim explodem na revelação
        seeds.forEach((el) => {
          const s = SEEDS[Number((el as HTMLElement).dataset.i)];
          tl.to(el, { x: () => Math.cos(s.a) * s.d * Math.max(W(), H()), y: () => Math.sin(s.a) * s.d * H(), scale: s.s, rotation: s.rot, duration: 1.3, ease: "expo.out" }, 3.75)
            .to(el, { y: () => `+=${H() * 0.25}`, opacity: 0, duration: 1.2, ease: "power2.in" }, 5.0);
        });

        // leve inclinação seguindo o mouse
        if (window.matchMedia("(pointer: fine)").matches) {
          const tilt = q("[data-tilt]");
          const rx = gsap.quickTo(tilt, "rotationX", { duration: 0.6, ease: "power3.out" });
          const ry = gsap.quickTo(tilt, "rotationY", { duration: 0.6, ease: "power3.out" });
          const onMove = (e: PointerEvent) => {
            const r = stage.getBoundingClientRect();
            ry(((e.clientX - r.left) / r.width - 0.5) * 30);
            rx(-((e.clientY - r.top) / r.height - 0.5) * 22);
          };
          stage.addEventListener("pointermove", onMove);
          return () => stage.removeEventListener("pointermove", onMove);
        }
      }, root);
      ScrollTrigger.refresh();
    })();
    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [animated]);

  /* ───── mordidas ───── */
  const crumbs = useCallback(
    (a: number, d: number) => {
      const host = crumbsRef.current;
      const coin = coinRef.current;
      if (!host || !coin) return;
      const r = coin.getBoundingClientRect();
      const hr = host.getBoundingClientRect();
      const bx = r.left - hr.left + r.width * (0.5 + Math.cos(a) * d);
      const by = r.top - hr.top + r.height * (0.5 + Math.sin(a) * d);
      const n = lite ? 8 : 16;
      for (let i = 0; i < n; i++) {
        const el = document.createElement("span");
        const seed = i % 5 === 0;
        const size = seed ? 7 : 5 + Math.random() * 10;
        el.style.cssText = `position:absolute;left:${bx}px;top:${by}px;width:${size}px;height:${seed ? size * 0.55 : size}px;margin:${-size / 2}px;pointer-events:none;${
          seed
            ? `border-radius:50%;background:${i % 2 ? "#1b1410" : "#f3e2c2"}`
            : `background:url(${IMG}) ${Math.round(Math.random() * 100)}% ${Math.round(Math.random() * 100)}% / 260px;clip-path:polygon(50% 0,100% 38%,82% 100%,18% 100%,0 38%)`
        }`;
        host.appendChild(el);
        const out = a + (Math.random() - 0.5) * 1.6;
        const sp = 40 + Math.random() * 120;
        const dx = Math.cos(out) * sp;
        const dy = Math.sin(out) * sp - 40 - Math.random() * 60;
        el.animate(
          [
            { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
            { transform: `translate(${dx * 0.6}px, ${dy * 0.6}px) rotate(${Math.random() * 300}deg)`, opacity: 1, offset: 0.35 },
            { transform: `translate(${dx}px, ${dy + 260}px) rotate(${Math.random() * 600}deg)`, opacity: 0 },
          ],
          { duration: 900 + Math.random() * 400, easing: "cubic-bezier(.2,.6,.4,1)" },
        ).onfinish = () => el.remove();
      }
      // onomatopeia
      const word = document.createElement("span");
      word.textContent = SOUNDS[Math.floor(Math.random() * SOUNDS.length)];
      word.className = "font-display font-black uppercase text-carrot-500";
      word.style.cssText = `position:absolute;left:${bx}px;top:${by}px;font-size:clamp(1.6rem,4vw,2.6rem);pointer-events:none;white-space:nowrap;-webkit-text-stroke:2px #350c05;transform:translate(-50%,-50%)`;
      host.appendChild(word);
      word.animate(
        [
          { transform: "translate(-50%,-50%) scale(.4) rotate(-12deg)", opacity: 0 },
          { transform: "translate(-50%,-120%) scale(1.1) rotate(-6deg)", opacity: 1, offset: 0.25 },
          { transform: "translate(-50%,-210%) scale(1) rotate(-4deg)", opacity: 0 },
        ],
        { duration: 800, easing: "ease-out" },
      ).onfinish = () => word.remove();
    },
    [lite],
  );

  const bite = useCallback(
    (clientX?: number, clientY?: number) => {
      if (!revealed.current || done) return;
      const coin = coinRef.current;
      if (!coin) return;
      let a: number;
      if (clientX === undefined || clientY === undefined) a = Math.random() * Math.PI * 2;
      else {
        const r = coin.getBoundingClientRect();
        a = Math.atan2(clientY - (r.top + r.height / 2), clientX - (r.left + r.width / 2));
      }
      // mordidas no mesmo lado vão entrando no biscoito
      const prev = bitesRef.current;
      const near = prev.filter((b) => Math.abs(Math.atan2(Math.sin(b.a - a), Math.cos(b.a - a))) < 0.6).length;
      const d = Math.max(0.12, 0.5 - near * 0.12);
      const next = [...prev, { a, d }];
      bitesRef.current = next;
      setBites(next);
      if (next.length >= MAX_BITES) setDone(true);
      crumbs(a, d);
      playSfx("chop");
      coin.animate(
        [{ transform: "scale(1)" }, { transform: "scale(0.94) rotate(-2deg)" }, { transform: "scale(1)" }],
        { duration: 220, easing: "ease-out" },
      );
    },
    [crumbs, done],
  );

  // biscoito novo entra com um "pop"
  useEffect(() => {
    if (round) coinRef.current?.animate([{ transform: "scale(0.3)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: 500, easing: "cubic-bezier(.2,1.6,.4,1)" });
  }, [round]);

  // quando acaba, vem outro biscoito
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => {
      bitesRef.current = [];
      setBites([]);
      setRound((r) => r + 1);
      setDone(false);
    }, 1600);
    return () => clearTimeout(t);
  }, [done]);

  const front = biteMask(bites, false);
  const back = biteMask(bites, true);
  const maskStyle = (extra: string[], base?: string): CSSProperties => {
    // o contorno do biscoito vai por último (embaixo): fora dele nada aparece, nem frestas de arredondamento
    const layers = [...extra, ...(base ? [`url(${base})`] : [])];
    if (!layers.length) return {};
    const v = layers.join(", ");
    return {
      maskImage: v,
      WebkitMaskImage: v,
      maskSize: "100% 100%",
      WebkitMaskSize: "100% 100%",
      maskRepeat: "no-repeat",
      WebkitMaskRepeat: "no-repeat",
      maskComposite: "intersect",
      WebkitMaskComposite: "source-in",
    } as CSSProperties;
  };
  const edges = lite ? 5 : EDGE_LAYERS;

  return (
    <div ref={root} className={animated ? "relative h-[230vh] sm:h-[260vh]" : "relative"}>
      <div data-stage className={`${animated ? "sticky top-0 h-dvh" : "relative min-h-[90svh] py-24"} overflow-hidden`}>
        {/* fundo escuro do suspense (some na revelação, revelando o creme da seção) */}
        <div data-dark aria-hidden="true" className="absolute inset-0 bg-[#1c0603]" style={{ opacity: animated ? 1 : 0 }} />
        <div
          data-spot
          aria-hidden="true"
          className="absolute left-1/2 top-0 h-full w-[140vmin] -translate-x-1/2 bg-[linear-gradient(to_bottom,rgba(255,220,160,0.5),rgba(255,200,130,0.12)_70%,transparent)] [clip-path:polygon(44%_0,56%_0,86%_100%,14%_100%)]"
          style={{ opacity: 0 }}
        />
        <p
          data-word
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 whitespace-nowrap font-display text-[clamp(5rem,17vw,16rem)] font-black uppercase leading-none text-transparent"
          style={{ WebkitTextStroke: "2px rgba(242,105,27,0.55)", opacity: animated ? 0.6 : 0.14, transform: "translate(-50%,-50%)" }}
        >
          Em breve
        </p>
        <div data-flash aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,#fff4dc,#ffc37a_40%,transparent_75%)]" style={{ opacity: 0 }} />

        {animated && (
          <p data-psiu className="absolute inset-x-5 top-[13%] text-center text-cream-50" style={{ opacity: 0 }}>
            <span className="block font-display text-[clamp(3rem,8vw,6rem)] font-black uppercase leading-none">Psiu…</span>
            <span className="mt-3 block text-lg text-cream-100/75">vem coisa nova por aí.</span>
          </p>
        )}

        {/* sementes de gergelim da revelação */}
        {animated &&
          SEEDS.map((s, i) =>
            lite && s.lite ? null : (
              <span
                key={i}
                data-seed
                data-i={i}
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 h-[0.7vmin] w-[1.3vmin] rounded-[50%]"
                style={{ background: s.dark ? "#1b1410" : "#f3e2c2", opacity: 0 }}
              />
            ),
          )}

        {/* o biscoito: recorte da foto real, com espessura (camadas) e face de trás */}
        <div
          data-coin
          className="absolute left-1/2 top-1/2 w-[min(64vmin,460px)]"
          style={{ perspective: "900px", transform: animated ? undefined : "translate(-50%,-50%)" }}
        >
          <div className={animated ? "" : "lg:translate-x-[20vw]"} style={{ transformStyle: "preserve-3d" }}>
            <div className="animate-float-slow motion-reduce:animate-none" style={{ transformStyle: "preserve-3d" }}>
              <div data-tilt style={{ transformStyle: "preserve-3d" }}>
                <div data-flip style={{ transformStyle: "preserve-3d" }}>
                  <button
                    ref={coinRef}
                    type="button"
                    aria-label="Dar uma trincada no biscoito do próximo lançamento"
                    onClick={(e) => bite(e.detail ? e.clientX : undefined, e.detail ? e.clientY : undefined)}
                    className="relative block aspect-square w-full cursor-pointer rounded-full outline-offset-8"
                    style={{ transformStyle: "preserve-3d", transition: "opacity .4s", opacity: done ? 0 : 1 }}
                  >
                    {/* face de trás */}
                    <span
                      aria-hidden="true"
                      className="absolute inset-0"
                      style={{ transform: `translateZ(${-THICK}px) rotateY(180deg)`, backfaceVisibility: "hidden", ...(bites.length ? maskStyle(back, IMG) : {}) }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- recorte transparente */}
                      <img src={IMG} alt="" width={640} height={640} draggable={false} className="size-full select-none brightness-[0.82] saturate-[1.1]" style={{ transform: "scaleX(-1)" }} />
                    </span>
                    {/* borda (espessura): o mesmo contorno, em tons de massa assada */}
                    {Array.from({ length: edges }).map((_, i) => (
                      <span
                        key={i}
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          transform: `translateZ(${(-THICK * (i + 0.5)) / edges}px)`,
                          background: i % 3 === 1 ? "#b8783a" : "#9c5b23",
                          ...maskStyle(front, IMG),
                        }}
                      />
                    ))}
                    {/* face da frente */}
                    <span aria-hidden="true" className="absolute inset-0" style={{ transform: "translateZ(1px)", backfaceVisibility: "hidden", ...(bites.length ? maskStyle(front, IMG) : {}) }}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- recorte transparente */}
                      <img src={IMG} alt="" width={640} height={640} draggable={false} className="size-full select-none" />
                      {/* silhueta do suspense */}
                      <span
                        data-silhouette
                        className="absolute inset-0 bg-[#0d0201]"
                        style={{ opacity: animated ? 1 : 0, ...maskStyle([], IMG) }}
                      />
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div ref={crumbsRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" />

        {/* título e dica */}
        <div className="absolute inset-x-5 bottom-[6%] text-center lg:bottom-auto lg:left-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:right-auto lg:top-1/2 lg:max-w-xl lg:-translate-y-1/2 lg:text-left">
          <div data-title>
            <p className="inline-flex items-center gap-2 rounded-full bg-maroon-900 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-cream-50">
              <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-carrot-500 motion-reduce:animate-none" />
              Próximo lançamento
            </p>
            <h2 id="lancamento-titulo" className="mt-5 font-display text-[clamp(2.6rem,6.4vw,6rem)] font-black uppercase leading-[1.08] text-maroon-900">
              Vem aí um novo <span className="text-carrot-500">crocante.</span>
            </h2>
          </div>
          <p data-hint className="mt-5 inline-flex items-center gap-2 text-base font-semibold text-maroon-800/80 lg:text-lg">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 text-carrot-500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 11V5a2 2 0 1 1 4 0v6m0-1a2 2 0 1 1 4 0v3a7 7 0 0 1-7 7h-.5a6 6 0 0 1-5-2.7L3 15.5a1.8 1.8 0 0 1 2.8-2.2L8 15V9" />
            </svg>
            {done ? "Acabou! Ainda bem que vem mais por aí…" : bites.length ? `Mais uma? (${MAX_BITES - bites.length} trincadas restantes)` : "Toque no biscoito para dar uma trincada"}
          </p>
        </div>
      </div>
    </div>
  );
}
