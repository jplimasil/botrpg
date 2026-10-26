// Copiado de necromancer-interactive-grimoire (src/features/scenario/board/elements/markerUtils.ts) — não editar; rode npm run sync-kit
import type { MarkerShape } from "../../model/types.js";

export interface CharacterInfo {
  name: string;
  retrato?: string;
}

const f = (n: number) => Math.round(n * 100) / 100;

/** Caminho da forma centrada na origem, com meia-largura r. */
export function markerPath(shape: MarkerShape, r: number): string {
  switch (shape) {
    case "circle":
      return `M ${-r} 0 A ${r} ${r} 0 1 0 ${r} 0 A ${r} ${r} 0 1 0 ${-r} 0 Z`;
    case "square":
      return `M ${-r} ${-r} H ${r} V ${r} H ${-r} Z`;
    case "triangle":
      return `M 0 ${-r} L ${r} ${r} L ${-r} ${r} Z`;
    case "diamond":
      return `M 0 ${-r} L ${r} 0 L 0 ${r} L ${-r} 0 Z`;
    case "hexagon": {
      const pts = [0, 1, 2, 3, 4, 5].map((i) => {
        const a = (Math.PI / 3) * i;
        return `${f(r * Math.cos(a))} ${f(r * Math.sin(a))}`;
      });
      return `M ${pts.join(" L ")} Z`;
    }
    case "star": {
      const pts = Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (Math.PI / 5) * i;
        const rr = i % 2 === 0 ? r : r * 0.45;
        return `${f(rr * Math.cos(a))} ${f(rr * Math.sin(a))}`;
      });
      return `M ${pts.join(" L ")} Z`;
    }
  }
}

export const safeId = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "_");

