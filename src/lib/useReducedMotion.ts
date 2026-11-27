"use client";

import { useSyncExternalStore } from "react";

/* Preferência "reduzir movimento", sem setState dentro de efeito.
   No servidor (e antes da hidratação) assume movimento reduzido: o HTML estático mostra a versão parada. */
const mq = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(mq);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

export const useReducedMotion = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(mq).matches,
    () => true,
  );
