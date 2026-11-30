import type { Metadata, Viewport } from "next";
import { Archivo, Big_Shoulders, Libre_Franklin } from "next/font/google";
import Script from "next/script";
import "./globals.css";

/** Títulos: condensada e forte, com cara de embalagem e cartaz. */
const display = Big_Shoulders({
  variable: "--font-bigshoulders",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

/** Texto corrido: grotesca clássica, sóbria. */
const body = Libre_Franklin({
  variable: "--font-franklin",
  subsets: ["latin"],
  display: "swap",
});

/** Logotipo: larga e pesada, como no rótulo. */
const logo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://trincoo.netlify.app"),
  title: "TRINCÔ — Chips de Cenoura | A cenoura nunca foi tão crocante.",
  description:
    "TRINCÔ: chips de cenoura assados na air fryer, feitos com azeite e sem açúcar adicionado. Uma nova forma de experimentar a cenoura.",
  openGraph: {
    title: "TRINCÔ — Chips de Cenoura",
    description: "A cenoura nunca foi tão crocante.",
    images: ["/images/rotulo-frontal.webp"],
    locale: "pt_BR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#350c05",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${display.variable} ${body.variable} ${logo.variable} antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh overflow-x-clip">
        {/* Marca, antes de pintar, se o movimento é permitido (a entrada do topo depende disso) */}
        <Script id="motion-ok" strategy="beforeInteractive">
          {"try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion-ok')}catch(e){}"}
        </Script>
        <a
          href="#conteudo"
          className="sr-only z-[100] rounded-full bg-carrot-500 px-5 py-3 font-semibold text-cream-50 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Pular para o conteúdo
        </a>
        {children}
      </body>
    </html>
  );
}
