type LogoProps = {
  tone?: "light" | "dark";
  className?: string;
};

/** Assinatura TRINCÔ: raios laranja, logotipo inclinado e traço sublinhado, como no rótulo. */
export function Logo({ tone = "light", className = "" }: LogoProps) {
  const text = tone === "light" ? "text-cream-50" : "text-maroon-800";
  return (
    <span className={`relative inline-block pb-[0.18em] leading-none ${className}`}>
      <svg
        viewBox="0 0 60 16"
        aria-hidden="true"
        className="absolute -top-[0.5em] left-[40%] w-[1.4em] -translate-x-1/2 text-carrot-500"
      >
        <path d="M16 15 L10 5" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M30 13 L30 2" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M44 15 L50 5" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
      </svg>
      <span
        className={`block font-logo font-black tracking-[-0.02em] -skew-x-[8deg] [font-variation-settings:'wdth'_118] ${text}`}
      >
        TRINCÔ
      </span>
      <svg
        viewBox="0 0 120 10"
        aria-hidden="true"
        className="absolute left-[6%] top-full h-[0.2em] w-[90%] text-carrot-500"
        preserveAspectRatio="none"
      >
        <path d="M4 7 Q60 -1 116 4" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
      </svg>
    </span>
  );
}
