import type { CSSProperties } from "react";

/**
 * Fotos reais dos chips TRINCÔ (WebP com fundo transparente, public/images/real/chips).
 * Cinco ângulos: frontal, inclinado, lateral (de perfil), diagonal e quebrado.
 */
export const CHIPS = {
  frontal: { src: "/images/real/chips/chip-01-frontal.webp", w: 720, h: 664 },
  inclinado: { src: "/images/real/chips/chip-02-inclinado.webp", w: 720, h: 613 },
  lateral: { src: "/images/real/chips/chip-03-lateral.webp", w: 720, h: 181 },
  diagonal: { src: "/images/real/chips/chip-04-diagonal.webp", w: 720, h: 640 },
  quebrado: { src: "/images/real/chips/chip-05-quebrado.webp", w: 720, h: 530 },
} as const;

export type ChipKind = keyof typeof CHIPS;

/** Chips inteiros, para alternar e evitar repetição. */
export const WHOLE_CHIPS: ChipKind[] = ["frontal", "inclinado", "diagonal", "lateral"];

/** Escolhe um chip inteiro de forma determinística a partir de um índice. */
export const chipAt = (i: number): ChipKind => WHOLE_CHIPS[((i % WHOLE_CHIPS.length) + WHOLE_CHIPS.length) % WHOLE_CHIPS.length];

/** Chip usado no chip grande que racha (ato 3) e como máscara das rachaduras. */
export const CHIP_IMG = CHIPS.frontal;

type ChipProps = {
  kind?: ChipKind;
  className?: string;
  style?: CSSProperties;
  shadow?: boolean;
  eager?: boolean;
};

/** Chip de cenoura real (decorativo). */
export function Chip({ kind = "frontal", className = "", style, shadow = true, eager = false }: ChipProps) {
  const img = CHIPS[kind];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- recorte transparente já otimizado (export estático)
    <img
      src={img.src}
      width={img.w}
      height={img.h}
      alt=""
      aria-hidden="true"
      draggable={false}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={`h-auto select-none ${shadow ? "drop-shadow-[0_18px_22px_rgba(20,4,0,0.45)]" : ""} ${className}`}
      style={style}
    />
  );
}
