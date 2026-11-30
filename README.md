# TRINCÔ — site institucional

Site da TRINCÔ (chips de cenoura), feito com Next.js 16, React 19, TypeScript e Tailwind CSS 4.

## Rodar

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start   # versão de produção
```

## Estrutura

```
src/app/            layout (fontes, metadados) · page (ordem das seções) · globals.css (paleta e animações)
src/components/     Header · Hero · ProductSection · Marquee · Benefits · Packaging · Jar · Story
                    Commercial · VideoPlayer · Footer · Logo · Chip · Reveal · SectionLabel
src/lib/site.ts     links do menu, configuração do comercial e dados do rótulo
public/images/      rótulos oficiais e recortes gerados
scripts/            prep-images.mjs (gera recortes/versões circulares a partir dos rótulos)
```

Ordem das seções: Hero (escuro) → Produto (claro) → faixa laranja → Benefícios (escuro) →
Embalagem (claro) → Nossa história (bege) → Comercial (escuro) → Rodapé (escuro).

## Adicionar o comercial

- **Arquivo de vídeo:** salve em `public/video/` e ajuste `COMMERCIAL.src` em `src/lib/site.ts`.
- **YouTube:** em `src/lib/site.ts`, preencha `COMMERCIAL.youtubeId` com o ID do vídeo.

Sem vídeo, o player mostra “Comercial em breve” ao clicar.

## Trocar ou adicionar fotos

Os rótulos estão em `public/images/rotulo-frontal.webp` e `rotulo-traseiro.webp`.
Se substituir esses arquivos, rode `node scripts/prep-images.mjs` para regenerar os recortes.

Fotos do pacote anterior (`produto-hero.jpg`, `cenouras.jpg`, `chips-macro.jpg`, `chips-em-movimento.jpg`)
podem ir em `public/images/` e substituir os `src` em `Hero.tsx`, `ProductSection.tsx` e `Benefits.tsx`.

## Paleta

| Token | Cor |
| --- | --- |
| `maroon-900` | #350c05 (marrom avermelhado) |
| `carrot-500` | #f2691b (laranja vibrante) |
| `cream-100` | #f8eedd (bege/off-white) |

## Fotos reais (recortes)

As imagens em `public/images/real/` são geradas por `python scripts/cutouts.py` (precisa de `numpy` e `Pillow`) a partir de `assets-src/`:

- `pote-mockup.png`: mockup oficial do pote (frente e verso).
- `trinco-foto-superior.jpg` e `trinco-foto-macro.jpg`: fotos reais do chip.
- `cenoura-pixabay-3179988.jpg`: cenoura com rama, do Pixabay (Licença Pixabay, uso livre, sem crédito obrigatório). Não vai para o repositório: baixe em https://pixabay.com/photos/carrot-leaf-flora-nature-vegetable-3179988/ (versão 1280 px) e salve em `assets-src/` para regerar o recorte.
- A fatia de cenoura sai da arte oficial do rótulo (`public/images/rotulo-frontal.webp`).

O comercial fica em `public/video/comercial-trinco-v2.mp4` (versão "Boom Apocalipse", comprimida para a web; o original fica em `assets-src/`).

## Pote 3D

O pote (tigela transparente com gomos, tampa em domo e o rótulo oficial na tampa) é modelado em three.js em `src/lib/potScene.ts` e exibido por `src/components/Pot3D.tsx`:
- Hero e aba "Pote": pote fechado balançando devagar.
- Sequência de rolagem: o pote sobe aberto, os chips caem dentro e a tampa fecha.
- `public/images/real/pote-3d.webp` é uma imagem parada do mesmo modelo, usada antes do 3D carregar e com "reduzir movimento".
