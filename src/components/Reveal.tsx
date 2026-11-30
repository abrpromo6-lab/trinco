"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  as?: ElementType;
  delay?: number;
  className?: string;
  /**
   * "fade": sobe e aparece (padrão);
   * "title": as palavras sobem uma a uma de dentro de uma máscara e o trecho laranja "acende"
   *          (o título precisa vir quebrado com `splitWords`, de @/lib/splitWords);
   * "image": a foto entra como uma cortina, de baixo para cima, com um leve zoom de aproximação.
   */
  variant?: "fade" | "title" | "image";
};

const VARIANT_CLASS = { fade: "reveal", title: "reveal-title", image: "reveal-image" } as const;

/** Revela o conteúdo quando entra na tela (respeita prefers-reduced-motion via CSS). */
export function Reveal({ children, as: Tag = "div", delay = 0, className = "", variant = "fade" }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("is-visible");
          io.disconnect();
        }
      },
      // dispara um pouco antes do meio da tela, para ninguém esperar o conteúdo aparecer
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag ref={ref} className={`${VARIANT_CLASS[variant]} ${className}`} style={{ "--delay": `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}
