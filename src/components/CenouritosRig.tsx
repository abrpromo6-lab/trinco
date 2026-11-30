/**
 * Cenouritos articulado: corpo com a textura original + braços, pernas, punhos, sapatos e katana em SVG.
 * Tudo é posicionado a cada quadro por `createRigRenderer` (src/lib/cenouritosRig.ts) a partir dos atributos data-r.
 */
import { BODY_BOX, EYES, FEET, LIMB, RIG_VIEW, SKIN } from "@/lib/cenouritosRig";
import { KatanaShapes } from "./Katana";

const HALO = "#fff0dc";
const SHOE = "#2a0f05";
const BROW = "#2b0f05";

export function CenouritosRig() {
  // par de membros: primeiro os contornos claros, depois os traços escuros (um não "corta" o outro)
  const limbs = (a: string, b: string, w: number) => (
    <>
      <path data-r={`${a}H`} fill="none" stroke={HALO} strokeWidth={w + 13} strokeLinecap="round" />
      <path data-r={`${b}H`} fill="none" stroke={HALO} strokeWidth={w + 13} strokeLinecap="round" />
      <path data-r={a} fill="none" stroke={LIMB} strokeWidth={w} strokeLinecap="round" />
      <path data-r={b} fill="none" stroke={LIMB} strokeWidth={w} strokeLinecap="round" />
    </>
  );
  const shoe = (name: string, dir: 1 | -1) => (
    <g data-r={name}>
      <g transform={`translate(${dir * 30} 8)`}>
        <ellipse rx="86" ry="42" fill={HALO} />
        <ellipse rx="80" ry="36" fill={SHOE} />
        <ellipse cx={dir * 20} cy="-14" rx="34" ry="11" fill="#fff" opacity="0.32" />
        <ellipse cx={dir * 34} cy="-20" rx="9" ry="5" fill="#fff" opacity="0.7" />
      </g>
    </g>
  );
  // punho fechado (segura a katana) e mão aberta (para bater uma na outra); o polegar fica do lado de dentro
  const fist = (name: string, thumb: 1 | -1) => (
    <g data-r={name}>
      <g data-r={`${name}c`}>
        <circle r="44" fill={HALO} opacity="0.85" />
        <circle r="37" fill={LIMB} />
        <path d="M-10 -26 Q 14 -30 24 -12" fill="none" stroke="#6e3417" strokeWidth="7" strokeLinecap="round" />
        <circle cx="-14" cy="-14" r="8" fill="#fff" opacity="0.22" />
      </g>
      <g data-r={`${name}o`} opacity="0" transform="scale(1.35)">
        <ellipse cx="0" cy="-10" rx="38" ry="52" fill={HALO} opacity="0.85" />
        <ellipse cx={thumb * 30} cy="2" rx="17" ry="25" transform={`rotate(${thumb * 32} ${thumb * 30} 2)`} fill={HALO} opacity="0.85" />
        <ellipse cx="0" cy="-10" rx="31" ry="45" fill={LIMB} />
        <ellipse cx={thumb * 30} cy="2" rx="11" ry="19" transform={`rotate(${thumb * 32} ${thumb * 30} 2)`} fill={LIMB} />
        <path d={`M${-thumb * 14} -46 L${-thumb * 14} -20 M0 -50 L0 -22 M${thumb * 14} -46 L${thumb * 14} -20`} stroke="#6e3417" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx={-thumb * 12} cy="-30" rx="7" ry="12" fill="#fff" opacity="0.2" />
      </g>
    </g>
  );

  return (
    <svg
      data-rig
      viewBox={`0 0 ${RIG_VIEW.w} ${RIG_VIEW.h}`}
      aria-hidden="true"
      focusable="false"
      className="absolute overflow-visible"
      style={{ left: 0, top: 0, width: 1, height: 1 }}
    >
      <defs>
        {EYES.map((e, i) => (
          <clipPath key={i} id={`cr-eye${i}`}>
            <ellipse cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} />
          </clipPath>
        ))}
        <clipPath id="cr-ground" clipPathUnits="userSpaceOnUse">
          <rect data-r="groundClip" x="-4000" y="-3000" width="9000" height="9000" />
        </clipPath>
        <linearGradient id="cr-trail" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="1" stopColor="#ffd59a" />
        </linearGradient>
      </defs>

      {/* sombra no chão */}
      <g data-r="shadow" transform={`translate(${FEET.x} ${FEET.y})`} opacity="0">
        <ellipse rx="300" ry="34" fill="#140400" />
      </g>

      {/* pernas e sapatos (atrás do corpo) */}
      {limbs("legL", "legR", 24)}
      {shoe("footL", -1)}
      {shoe("footR", 1)}

      {/* rastro do golpe em arco e a katana (atrás do corpo) */}
      <path data-r="trail" fill="url(#cr-trail)" opacity="0" />
      <path data-r="trailEdge" fill="none" stroke="#fffaf0" strokeWidth="10" strokeLinecap="round" opacity="0" />
      <g clipPath="url(#cr-ground)">
        <g data-r="katana">
          <KatanaShapes id="cr-kt" />
        </g>
      </g>

      {/* braços (saem de trás do corpo) */}
      {limbs("armL", "armR", 21)}

      {/* corpo: textura original (sorrindo) e, por cima, o rosto sério de samurai; pálpebras para piscar */}
      <g data-r="body">
        <image
          href="/images/real/cenouritos-corpo.webp"
          x={BODY_BOX.x}
          y={BODY_BOX.y}
          width={BODY_BOX.w}
          height={BODY_BOX.h}
          preserveAspectRatio="none"
        />
        <g data-r="serious">
          {/* mesma textura, sem a boca e as sobrancelhas originais */}
          <image
            href="/images/real/cenouritos-corpo-serio.webp"
            x={BODY_BOX.x}
            y={BODY_BOX.y}
            width={BODY_BOX.w}
            height={BODY_BOX.h}
            preserveAspectRatio="none"
          />
          {/* sobrancelhas franzidas (descem em direção ao centro) */}
          <path d="M392 500 Q 458 506 528 540 Q 532 556 520 566 Q 456 534 388 520 Q 380 508 392 500 Z" fill={BROW} />
          <path d="M772 452 Q 706 462 636 498 Q 630 514 644 523 Q 708 490 776 472 Q 784 460 772 452 Z" fill={BROW} />
          {/* boca firme, levemente para baixo */}
          <path d="M562 728 Q 606 708 652 724" fill="none" stroke={BROW} strokeWidth="12" strokeLinecap="round" />
          <path d="M590 748 Q 606 744 622 748" fill="none" stroke={BROW} strokeWidth="6" strokeLinecap="round" opacity="0.45" />
        </g>
        {EYES.map((e, i) => (
          <g key={i} clipPath={`url(#cr-eye${i})`}>
            <g data-r={`lidg${i}`}>
              <rect data-r={`lid${i}`} x={e.cx - e.rx - 30} y={e.cy - e.ry - 40} width={e.rx * 2 + 60} height="0" fill={SKIN} />
              <rect data-r={`lash${i}`} x={e.cx - e.rx - 30} y={e.cy - e.ry} width={e.rx * 2 + 60} height="10" rx="4" fill="#3a1606" opacity="0" />
            </g>
          </g>
        ))}
      </g>

      {/* braços na frente do corpo (só quando ele bate uma mão na outra) */}
      <g data-r="armsFront" opacity="0">
        {limbs("armLF", "armRF", 21)}
      </g>

      {/* punhos por cima (o da direita segura o cabo) */}
      {fist("fistL", 1)}
      {fist("fistR", -1)}

      {/* rastro horizontal do 2º corte (passa na frente do corpo) */}
      <path data-r="trail2" fill="url(#cr-trail)" opacity="0" />
    </svg>
  );
}
