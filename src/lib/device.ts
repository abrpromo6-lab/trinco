/**
 * Aparelho "leve": celulares, telas pequenas e aparelhos com pouca memória/processador.
 * Usado para reduzir animações e a resolução do 3D (sem depender de React).
 */
export const LITE_QUERY = "(max-width: 768px), (pointer: coarse)";

export function isLiteDevice() {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const weakCpu = (nav.hardwareConcurrency ?? 8) <= 4;
  const lowMemory = (nav.deviceMemory ?? 8) <= 4;
  return window.matchMedia(LITE_QUERY).matches || weakCpu || lowMemory;
}
