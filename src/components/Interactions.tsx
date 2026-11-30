"use client";

/**
 * Microinterações de mouse (só com mouse/trackpad e movimento permitido):
 *  - [data-magnetic]: o botão é levemente "puxado" pelo cursor quando ele chega perto;
 *  - [data-cursor-depth="n"]: luzes de fundo acompanham o cursor (parallax de n px).
 */
import { useEffect } from "react";

export function Interactions() {
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const magnets = Array.from(document.querySelectorAll<HTMLElement>("[data-magnetic]")).map((el) => ({ el, x: 0, y: 0, tx: 0, ty: 0 }));
    const layers = Array.from(document.querySelectorAll<HTMLElement>("[data-cursor-depth]")).map((el) => ({
      el,
      depth: Number(el.dataset.cursorDepth) || 0,
    }));
    const cursor = { x: 0, y: 0, tx: 0, ty: 0, px: -1e4, py: -1e4 };
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      cursor.px = e.clientX;
      cursor.py = e.clientY;
      cursor.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      cursor.ty = (e.clientY / window.innerHeight - 0.5) * 2;
      for (const m of magnets) {
        const r = m.el.getBoundingClientRect();
        const dx = cursor.px - (r.left + r.width / 2);
        const dy = cursor.py - (r.top + r.height / 2);
        const reach = Math.max(r.width, r.height) * 0.9;
        const near = Math.hypot(dx / (r.width / 2 + reach * 0.4), dy / (r.height / 2 + reach * 0.4)) < 1;
        m.tx = near ? dx * 0.18 : 0;
        m.ty = near ? dy * 0.28 : 0;
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const tick = () => {
      raf = 0;
      let moving = false;
      cursor.x += (cursor.tx - cursor.x) * 0.07;
      cursor.y += (cursor.ty - cursor.y) * 0.07;
      if (Math.abs(cursor.tx - cursor.x) > 0.001 || Math.abs(cursor.ty - cursor.y) > 0.001) moving = true;
      for (const l of layers) l.el.style.translate = `${(cursor.x * l.depth).toFixed(2)}px ${(cursor.y * l.depth).toFixed(2)}px`;
      for (const m of magnets) {
        m.x += (m.tx - m.x) * 0.16;
        m.y += (m.ty - m.y) * 0.16;
        if (Math.abs(m.tx - m.x) > 0.05 || Math.abs(m.ty - m.y) > 0.05) moving = true;
        m.el.style.translate = `${m.x.toFixed(2)}px ${m.y.toFixed(2)}px`;
      }
      if (moving) raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      for (const m of magnets) m.el.style.translate = "";
      for (const l of layers) l.el.style.translate = "";
    };
  }, []);

  return null;
}
