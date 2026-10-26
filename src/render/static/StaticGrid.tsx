import type { GridConfig } from "../kit/model/types.js";

interface Props {
  grid: GridConfig;
  /** Espessura das linhas em unidades do mundo (1 px na imagem final). */
  lineWidth: number;
}

/** Pergaminho com grão, grade em linhas reais e moldura dourada, em coordenadas do mundo. */
export function StaticGrid({ grid, lineWidth }: Props) {
  const w = grid.cols * grid.cell;
  const h = grid.rows * grid.cell;
  let d = "";
  for (let c = 0; c <= grid.cols; c++) d += `M ${c * grid.cell} 0 V ${h} `;
  for (let r = 0; r <= grid.rows; r++) d += `M 0 ${r * grid.cell} H ${w} `;
  return (
    <g>
      <defs>
        <radialGradient id="parch" cx="50%" cy="45%" r="75%">
          <stop offset="0" stopColor="#cdb98f" />
          <stop offset="0.7" stopColor="#a88e62" />
          <stop offset="1" stopColor="#6b5534" />
        </radialGradient>
        <filter id="grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves={2} seed={7} />
          <feColorMatrix type="matrix" values="0 0 0 0 0.22  0 0 0 0 0.16  0 0 0 0 0.1  0.28 0 0 0 0" />
        </filter>
      </defs>
      <rect x={0} y={0} width={w} height={h} fill="url(#parch)" />
      <rect x={0} y={0} width={w} height={h} filter="url(#grain)" />
      <path data-grid="" d={d.trim()} fill="none" stroke="#3a2a1c" strokeOpacity={0.35} strokeWidth={lineWidth} />
      <rect x={0} y={0} width={w} height={h} fill="none" stroke="#8a6a32" strokeWidth={lineWidth * 2} />
    </g>
  );
}
