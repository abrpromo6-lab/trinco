"use client";

import { useEffect, useState } from "react";
import { NAV_LINKS } from "@/lib/site";
import { Logo } from "./Logo";

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const solid = scrolled || open;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-500 ${
        solid ? "bg-maroon-950/85 shadow-[0_10px_40px_-20px_rgba(0,0,0,0.7)] backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-8">
        <a href="#topo" aria-label="TRINCÔ — voltar ao início" className="pt-2 text-[1.65rem]">
          <Logo />
        </a>

        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex items-center gap-7 xl:gap-9">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  className="group relative whitespace-nowrap text-[0.92rem] font-medium text-cream-100/80 transition-colors hover:text-cream-50"
                >
                  {l.label}
                  <span className="absolute -bottom-1.5 left-0 h-[2px] w-full origin-left scale-x-0 rounded-full bg-carrot-500 transition-transform duration-300 group-hover:scale-x-100" />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <a
          href="#comercial"
          data-magnetic
            className="btn-shine hidden rounded-full border border-cream-50/25 px-5 py-2.5 text-sm font-semibold text-cream-50 hover:border-carrot-500 hover:bg-carrot-500 xl:inline-flex"
        >
          Assista ao comercial
        </a>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="menu-mobile"
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          className="relative grid size-11 place-items-center rounded-full border border-cream-50/20 text-cream-50 lg:hidden"
        >
          <span
            className={`absolute h-[2px] w-5 rounded bg-current transition-transform duration-300 ${open ? "rotate-45" : "-translate-y-[5px]"}`}
          />
          <span
            className={`absolute h-[2px] w-5 rounded bg-current transition-transform duration-300 ${open ? "-rotate-45" : "translate-y-[5px]"}`}
          />
        </button>
      </div>

      <div
        id="menu-mobile"
        hidden={!open}
        className="h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-cream-50/10 bg-maroon-950 px-6 pb-10 pt-8 lg:hidden"
      >
        <nav aria-label="Menu móvel">
          <ul className="flex flex-col">
            {NAV_LINKS.map((l) => (
              <li key={l.href} className="border-b border-cream-50/10">
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="block py-5 font-display text-4xl font-black uppercase text-cream-50"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
