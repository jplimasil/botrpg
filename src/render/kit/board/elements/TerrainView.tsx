// Copiado de necromancer-interactive-grimoire (src/features/scenario/board/elements/TerrainView.tsx) — não editar; rode npm run sync-kit
import type { TerrainElement } from "../../model/types.js";
import { safeId } from "./markerUtils.js";

export function TerrainView({ el }: { el: TerrainElement }) {
  const { x, y, w, h } = el.geometry;
  const { preset, color, opacity, label } = el.style;
  const hatchId = `hatch-${safeId(el.id)}`;
  return (
    <g>
      {preset === "perigo" ? (
        <defs>
          <pattern id={hatchId} width={12} height={12} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1={0} y1={0} x2={0} y2={12} stroke={color} strokeWidth={4} strokeOpacity={Math.min(1, opacity + 0.35)} />
          </pattern>
        </defs>
      ) : null}
      <rect x={x} y={y} width={w} height={h} fill={color} fillOpacity={opacity} />
      {preset === "perigo" ? <rect x={x} y={y} width={w} height={h} fill={`url(#${hatchId})`} /> : null}
      {preset === "magia" ? (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeDasharray="8 6"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      {label ? (
        <text x={x + 6} y={y + 6} dominantBaseline="hanging" fontFamily="Cinzel, serif" fontSize={14} fill="#2a1d12" pointerEvents="none">
          {label}
        </text>
      ) : null}
    </g>
  );
}
