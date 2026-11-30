export const NAV_LINKS = [
  { href: "#produto", label: "Produto" },
  { href: "#beneficios", label: "Benefícios" },
  { href: "#embalagem", label: "Embalagem" },
  { href: "#historia", label: "Nossa história" },
  { href: "#comercial", label: "Comercial" },
  { href: "#lancamento", label: "Em breve" },
] as const;

/**
 * Comercial da TRINCÔ.
 * - Arquivo local: `public/video/comercial-trinco-v2.mp4` (versão "Boom Apocalipse", 0:27, 720p otimizado para a web).
 * - YouTube: preencha `youtubeId` (ex.: "dQw4w9WgXcQ") e ele terá prioridade.
 */
export const COMMERCIAL = {
  src: "/video/comercial-trinco-v2.mp4",
  youtubeId: "",
  poster: "/images/real/comercial-capa.webp",
};

/** Dados reais do rótulo traseiro (embalagem de 40 g = 1 porção). */
export const NUTRITION = {
  servings: 1,
  portion: "40 g",
  netWeight: "40 g",
  energy: "71 kcal",
  carbs: "14,9 g",
  protein: "0,3 g",
  fat: "1,0 g",
  fiber: "0,4 g",
  addedSugar: "0 g",
  transFat: "0 g",
  sodium: "213 mg",
  sodiumVD: "11%",
  ingredients: ["farinha de arroz", "cenoura cozida", "amido de milho", "azeite", "lemon pepper", "sal", "páprica defumada"],
};
