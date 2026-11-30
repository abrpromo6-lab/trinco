import { cloneElement, isValidElement, type CSSProperties, type ReactNode } from "react";

/**
 * Quebra o texto de um título em palavras (`.rw > span`) para a revelação palavra por palavra
 * (CSS em globals.css, classe `reveal-title`). Mantém os elementos internos, como o trecho laranja,
 * que recebe a classe `title-hl` para o brilho. Roda no servidor, junto com o resto do HTML.
 */
export function splitWords(node: ReactNode, counter = { i: 0 }): ReactNode {
  if (typeof node === "string") {
    return node.split(/(\s+)/).map((part) => {
      if (part === "" || /^\s+$/.test(part)) return part;
      const i = counter.i++;
      return (
        <span key={`w${i}`} className="rw">
          <span style={{ ["--i" as string]: i } as CSSProperties}>{part}</span>
        </span>
      );
    });
  }
  if (Array.isArray(node)) return node.map((n) => splitWords(n, counter));
  if (isValidElement<{ children?: ReactNode; className?: string }>(node)) {
    const cls = node.props.className;
    const highlight = typeof cls === "string" && cls.includes("text-carrot-500");
    return cloneElement(
      node,
      { key: node.key ?? `e${counter.i}`, className: highlight ? `${cls} title-hl` : cls },
      splitWords(node.props.children, counter),
    );
  }
  return node;
}
