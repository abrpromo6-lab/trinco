import { NAV_LINKS } from "@/lib/site";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="relative border-t border-cream-50/10 bg-maroon-950 text-cream-100">
      <div className="mx-auto max-w-7xl px-5 pb-10 pt-16 sm:px-8 sm:pt-20">
        <div className="flex flex-col justify-between gap-12 md:flex-row md:items-end">
          <div>
            <a href="#topo" aria-label="TRINCÔ — voltar ao início" className="inline-block pt-3 text-5xl sm:text-6xl">
              <Logo />
            </a>
            <p className="mt-6 max-w-xs text-cream-100/70">A cenoura nunca foi tão crocante.</p>
          </div>

          <nav aria-label="Rodapé">
            <ul className="grid grid-cols-2 gap-x-12 gap-y-3 sm:flex sm:gap-8">
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="text-sm text-cream-100/70 transition-colors hover:text-carrot-400">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-cream-50/10 pt-8 text-xs leading-relaxed text-cream-100/50 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl">
            Projeto acadêmico do curso de Nutrição.
          </p>
          <p>TRINCÔ · Chips de cenoura</p>
        </div>
      </div>
    </footer>
  );
}
