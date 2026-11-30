import { Benefits } from "@/components/Benefits";
import { Commercial } from "@/components/Commercial";
import { CrunchSequence } from "@/components/CrunchSequence";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Interactions } from "@/components/Interactions";
import { IntroChip } from "@/components/IntroChip";
import { Marquee } from "@/components/Marquee";
import { NextLaunch } from "@/components/NextLaunch";
import { Packaging } from "@/components/Packaging";
import { ProductSection } from "@/components/ProductSection";
import { Story } from "@/components/Story";

export default function Home() {
  return (
    <>
      <IntroChip />
      <Header />
      <main id="conteudo">
        <Hero />
        <CrunchSequence />
        <ProductSection />
        <Marquee />
        <Benefits />
        <Packaging />
        <Story />
        <Commercial />
        <NextLaunch />
      </main>
      <Footer />
      <Interactions />
    </>
  );
}
