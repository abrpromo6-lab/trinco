/**
 * Katana em estilo desenho animado (contorno escuro, como o Cenouritos):
 * lâmina curva de aço com fio claro e brilhos, guarda redonda e cabo preto com losangos dourados.
 * Desenhada na horizontal (coordenadas 0–1000 × 0–120), ponta para a direita.
 * O ponto da empunhadura (onde a mão segura) é KATANA_GRIP; a ponta da lâmina é KATANA_TIP.
 */
export const KATANA_GRIP = { x: 128, y: 66 };
export const KATANA_TIP = { x: 990, y: 8 };

const INK = "#2a140c";
const BLADE = "M282 56 C520 52 760 38 990 8 C800 52 560 76 282 80 Z";

/** Só as formas (um <g>), para usar dentro de outro SVG. `id` deixa os gradientes únicos na página. */
export function KatanaShapes({ id = "kt" }: { id?: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e6eaec" />
          <stop offset="0.45" stopColor="#b3babf" />
          <stop offset="1" stopColor="#7b848a" />
        </linearGradient>
        <linearGradient id={`${id}-guard`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3d27a" />
          <stop offset="0.55" stopColor="#c9962f" />
          <stop offset="1" stopColor="#8a5f17" />
        </linearGradient>
        <clipPath id={`${id}-grip-clip`}>
          <path d="M18 48 L238 52 L238 80 L18 84 Z" />
        </clipPath>
        <clipPath id={`${id}-blade-clip`}>
          <path d={BLADE} />
        </clipPath>
      </defs>

      {/* lâmina curva */}
      <path d={BLADE} fill={`url(#${id}-steel)`} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <g clipPath={`url(#${id}-blade-clip)`}>
        {/* fio mais claro e linha da têmpera (hamon) */}
        <path d="M282 72 C560 68 790 48 990 8" fill="none" stroke="#f7f9fa" strokeWidth="9" opacity="0.95" />
        <path d="M300 66 C380 62 420 68 480 63 C540 58 590 64 650 58 C720 52 780 50 860 38" fill="none" stroke="#ffffff" strokeWidth="3" opacity="0.55" />
        {/* brilhos diagonais */}
        <path d="M600 38 L628 38 L596 84 L568 84 Z" fill="#ffffff" opacity="0.85" />
        <path d="M640 34 L652 34 L620 80 L608 80 Z" fill="#ffffff" opacity="0.6" />
      </g>

      {/* habaki (dourado) */}
      <path d="M262 52 L290 54 L290 82 L262 84 Z" fill={`url(#${id}-guard)`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      {/* tsuba (guarda redonda, dourada) */}
      <ellipse cx="252" cy="68" rx="20" ry="46" fill={`url(#${id}-guard)`} stroke={INK} strokeWidth="5" />
      <ellipse cx="249" cy="68" rx="7" ry="28" fill="#6b4a12" opacity="0.5" />

      {/* tsuka (cabo preto) com trançado e losangos dourados */}
      <path d="M18 48 L238 52 L238 80 L18 84 Z" fill="#1d1a18" />
      <g clipPath={`url(#${id}-grip-clip)`}>
        {Array.from({ length: 10 }).map((_, i) => {
          const x = 34 + i * 21.5;
          return <path key={i} d={`M${x} 52 L${x + 9} 66 L${x} 80 L${x - 9} 66 Z`} fill="#d4a63c" />;
        })}
        {Array.from({ length: 11 }).map((_, i) => {
          const x = 23 + i * 21.5;
          return <path key={`x${i}`} d={`M${x} 46 L${x + 21} 86 M${x + 21} 46 L${x} 86`} stroke="#0d0b0a" strokeWidth="5" />;
        })}
      </g>
      <path d="M18 48 L238 52 L238 80 L18 84 Z" fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      {/* kashira (ponta do cabo, dourada) */}
      <ellipse cx="16" cy="66" rx="10" ry="19" fill={`url(#${id}-guard)`} stroke={INK} strokeWidth="5" />
    </g>
  );
}

export function Katana({ className = "", id = "kt" }: { className?: string; id?: string }) {
  return (
    <svg viewBox="0 0 1000 120" aria-hidden="true" focusable="false" className={className}>
      <KatanaShapes id={id} />
    </svg>
  );
}
