"use client";

import { useSyncExternalStore } from "react";
import { isLiteDevice, LITE_QUERY } from "./device";

/**
 * Modo leve (celulares e aparelhos mais fracos): menos elementos animados, sem desfoques em movimento
 * e 3D em resolução menor. No servidor devolve `false`; as partes animadas só aparecem após a hidratação.
 */
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(LITE_QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

export const useLiteMode = () => useSyncExternalStore(subscribe, isLiteDevice, () => false);
