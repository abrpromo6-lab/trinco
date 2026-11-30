/**
 * Sinal de "a abertura terminou": libera a entrada do topo (classe `intro-done` no <html>).
 * Quem chega depois da abertura recebe o aviso na hora.
 */
const EVENT = "trinco:reveal";
let done = false;

/** Executa `cb` quando a abertura terminar (ou na hora, se já terminou). Retorna a função de limpeza. */
export function onIntroReveal(cb: () => void) {
  if (done || document.documentElement.classList.contains("intro-done")) {
    cb();
    return () => {};
  }
  window.addEventListener(EVENT, cb, { once: true });
  return () => window.removeEventListener(EVENT, cb);
}

/** Marca a abertura como terminada (só uma vez). */
export function markIntroDone() {
  if (done) return;
  done = true;
  document.documentElement.classList.add("intro-done");
  window.dispatchEvent(new Event(EVENT));
}
