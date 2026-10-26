// Copiado de necromancer-interactive-grimoire (src/features/scenario/board/elements/MarkerView.tsx) — não editar; rode npm run sync-kit
import type { GridConfig, MarkerElement } from "../../model/types.js";

import { markerPath, safeId, type CharacterInfo } from "./markerUtils.js";

interface Props {
  el: MarkerElement;
  grid: GridConfig;
  character?: CharacterInfo;
}

export function MarkerView({ el, grid, character }: Props) {
  const { shape, size, fill, stroke, strokeWidth, label } = el.style;
  const s = size * grid.cell;
  const r = s / 2;
  const d = markerPath(shape, r);
  const portrait = character?.retrato?.startsWith("data:image/") ? character.retrato : undefined;
  const clipId = `clip-${safeId(el.id)}`;
  const initial = character ? (Array.from(character.name.trim())[0]?.toUpperCase() ?? "?") : "";
  const text = character ? (portrait ? "" : initial) : label;
  const fontSize = Math.max(8, s * 0.32);
  return (
    <g transform={`translate(${el.geometry.x} ${el.geometry.y})`}>
      <path d={d} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      {portrait ? (
        <>
          <clipPath id={clipId}>
            <path d={d} />
          </clipPath>
          <image
            href={portrait}
            x={-r}
            y={-r}
            width={s}
            height={s}
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${clipId})`}
          />
        </>
      ) : null}
      {character ? <path d={d} fill="none" stroke="#e8c46a" strokeWidth={3} strokeLinejoin="round" /> : null}
      {text ? (
        <text
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="Cinzel, serif"
          fontWeight={600}
          fontSize={fontSize}
          fill="#ffffff"
          stroke="#0d0905"
          strokeWidth={fontSize * 0.18}
          paintOrder="stroke"
          pointerEvents="none"
        >
          {text}
        </text>
      ) : null}
    </g>
  );
}
