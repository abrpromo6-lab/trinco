"use client";

/**
 * Número que conta de 0 até o valor quando aparece na tela (ex.: "2,7 g", "123 kcal").
 * Espera a abertura terminar; com "reduzir movimento" (ou sem JavaScript) mostra o valor direto.
 */
import { useEffect, useRef } from "react";
import { onIntroReveal } from "@/lib/introGate";

type Props = { value: string; className?: string; delay?: number };

export function CountUp({ value, className = "", delay = 0 }: Props) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const m = value.match(/^(\D*)([\d.,]+)(.*)$/);
    if (!el || !m || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [, prefix, num, suffix] = m;
    const decimals = num.includes(",") ? num.split(",")[1].length : 0;
    const target = parseFloat(num.replace(/\./g, "").replace(",", "."));
    const format = (n: number) => `${prefix}${n.toFixed(decimals).replace(".", ",")}${suffix}`;

    el.textContent = format(0);
    let raf = 0;
    let started = false;
    let visible = false;
    let revealed = false;

    const start = () => {
      if (started || !visible || !revealed) return;
      started = true;
      const t0 = performance.now() + delay;
      const duration = 1400;
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - t0) / duration));
        el.textContent = format(target * (1 - Math.pow(1 - t, 3)));
        if (t < 1) raf = requestAnimationFrame(tick);
        else el.textContent = value;
      };
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        visible = true;
        io.disconnect();
        start();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    const offReveal = onIntroReveal(() => {
      revealed = true;
      start();
    });

    return () => {
      io.disconnect();
      offReveal();
      cancelAnimationFrame(raf);
      el.textContent = value;
    };
  }, [value, delay]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {value}
    </span>
  );
}
