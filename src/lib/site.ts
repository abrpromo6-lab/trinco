export const NAV_LINKS = [
  { href: "#produto", label: "Produto" },
  { href: "#beneficios", label: "Benefícios" },
  { href: "#embalagem", label: "Embalagem" },
  { href: "#historia", label: "Nossa história" },
  { href: "#comercial", label: "Comercial" },
] as const;

/**
 * Comercial da TRINCÔ.
 * - Arquivo local: coloque o vídeo em `public/video/comercial-trinco.mp4`.
 * - YouTube: preencha `youtubeId` (ex.: "dQw4w9WgXcQ") e ele terá prioridade.
 */
export const COMMERCIAL = {
  src: "/video/comercial-trinco.mp4",
  youtubeId: "",
  poster: "/images/real/comercial-capa.webp",
};

/** Dados reais do rótulo traseiro (porção de 25 g). */
export const NUTRITION = {
  servings: 4,
  portion: "25 g",
  portionChips: "cerca de 12 chips",
  netWeight: "100 g",
  energy: "123 kcal",
  fiber: "2,7 g",
  fiberVD: "11%",
  sodium: "168 mg",
  ingredients: [
    "Cenoura",
    "óleo vegetal",
    "sal",
    "páprica",
    "alho",
    "cebola",
    "orégano",
    "pimenta-do-reino",
  ],
};
