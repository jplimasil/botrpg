// Copiado de necromancer-interactive-grimoire (src/features/scenario/board/elements/TextView.tsx) — não editar; rode npm run sync-kit
import { elementBounds } from "../../model/geometry.js";
import type { GridConfig, TextElement } from "../../model/types.js";

export function TextView({ el, grid }: { el: TextElement; grid: GridConfig }) {
  const { text, size, color, background } = el.style;
  const { x, y } = el.geometry;
  const lines = text.split("\n");
  const b = elementBounds(el, grid);
  return (
    <g>
      {background ? (
        <rect x={b.x - 4} y={b.y - 4} width={b.w + 8} height={b.h + 8} rx={3} fill={background} fillOpacity={0.9} />
      ) : null}
      <text x={x} y={y} dominantBaseline="hanging" fontFamily="Cinzel, serif" fontSize={size} fill={color}>
        {lines.map((line, i) => (
          <tspan key={i} x={x} dy={i === 0 ? 0 : size * 1.3}>
            {line === "" ? " " : line}
          </tspan>
        ))}
      </text>
    </g>
  );
}
