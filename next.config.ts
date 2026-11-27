import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Exporta o site como arquivos estáticos (pasta `out`) para hospedar no Netlify.
  output: "export",
  // As imagens já estão otimizadas em WebP; não há servidor de imagens no export estático.
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
