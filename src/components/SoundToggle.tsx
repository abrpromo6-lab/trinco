"use client";

import { useSyncExternalStore } from "react";
import { onSfxChange, setSfx, sfxEnabled } from "@/lib/sfx";

/** Botão discreto para ligar os efeitos sonoros da cena (começa sempre desligado). */
export function SoundToggle({ className = "" }: { className?: string }) {
  const on = useSyncExternalStore(onSfxChange, sfxEnabled, () => false);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => setSfx(!on)}
      className={`inline-flex items-center gap-2 rounded-full border border-cream-50/25 bg-maroon-900/55 px-3.5 py-2 text-xs font-bold uppercase tracking-[0.14em] text-cream-50/85 backdrop-blur-sm transition hover:border-cream-50/50 hover:text-cream-50 ${className}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none" />
        {on ? (
          <>
            <path d="M16 9.5a3.5 3.5 0 0 1 0 5" />
            <path d="M18.5 7a7 7 0 0 1 0 10" />
          </>
        ) : (
          <path d="M16.5 9.5l5 5m0-5l-5 5" />
        )}
      </svg>
      {on ? "Som ligado" : "Som"}
    </button>
  );
}
