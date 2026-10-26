// Copiado de necromancer-interactive-grimoire (src/features/scenario/board/elements/StrokeView.tsx) — não editar; rode npm run sync-kit
import type { StrokeElement } from "../../model/types.js";

export function StrokeView({ el }: { el: StrokeElement }) {
  const p = el.geometry.points;
  const { color, width, opacity } = el.style;
  if (p.length < 2) return null;
  if (p.length === 2) {
    return <circle cx={p[0]} cy={p[1]} r={width / 2} fill={color} opacity={opacity} />;
  }
  let d = `M ${p[0]} ${p[1]}`;
  for (let i = 2; i + 1 < p.length; i += 2) d += ` L ${p[i]} ${p[i + 1]}`;
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeOpacity={opacity}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
