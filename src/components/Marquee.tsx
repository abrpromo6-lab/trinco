const WORDS = ["Crocante", "Assado na air fryer", "Zero açúcar adicionado", "Sem conservantes", "Feito com azeite"];

export function Marquee() {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {WORDS.map((w) => (
        <li key={w} className="flex items-center whitespace-nowrap">
          <span className="px-8 font-display text-3xl font-black uppercase sm:text-5xl">{w}</span>
          <span aria-hidden="true" className="text-xl text-maroon-900/60">
            ✦
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="relative z-10 overflow-hidden bg-[linear-gradient(to_bottom,var(--color-cream-100)_50%,var(--color-maroon-900)_50%)] py-2">
      <div className="-rotate-[1.4deg] bg-carrot-500 py-5 text-maroon-900 shadow-[0_20px_50px_-20px_rgba(53,12,5,0.6)]">
        <div className="flex w-max animate-marquee motion-reduce:animate-none">
          {row(false)}
          {row(true)}
        </div>
      </div>
    </div>
  );
}
