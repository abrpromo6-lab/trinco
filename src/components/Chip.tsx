import type { CSSProperties } from "react";

/** Foto real de um chip TRINCÔ, recortada (scripts/cutouts.py). */
export const CHIP_IMG = { src: "/images/real/chip.webp", w: 378, h: 479 } as const;

type ChipProps = {
  className?: string;
  style?: CSSProperties;
  shadow?: boolean;
};

/** Chip de cenoura real (decorativo). */
export function Chip({ className = "", style, shadow = true }: ChipProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- recorte transparente já otimizado (export estático)
    <img
      src={CHIP_IMG.src}
      width={CHIP_IMG.w}
      height={CHIP_IMG.h}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      className={`h-auto select-none ${shadow ? "drop-shadow-[0_18px_22px_rgba(20,4,0,0.45)]" : ""} ${className}`}
      style={style}
    />
  );
}
