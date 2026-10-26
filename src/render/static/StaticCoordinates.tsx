import { colLabel } from "../kit/model/geometry.js";
import type { GridConfig } from "../kit/model/types.js";

interface Props {
  grid: GridConfig;
  /** Pixels por unidade do mundo na imagem final. */
  scale: number;
  /** Largura da faixa de coordenadas, em unidades do mundo. */
  margin: number;
}

/** Letras das colunas no topo e números das linhas à esquerda, espaçados quando as células ficam pequenas. */
export function StaticCoordinates({ grid, scale, margin }: Props) {
  const cellPx = grid.cell * scale;
  const colStep = Math.max(1, Math.ceil(24 / cellPx));
  const rowStep = Math.max(1, Math.ceil(14 / cellPx));
  const fontSize = 13 / scale;
  const w = grid.cols * grid.cell;
  const h = grid.rows * grid.cell;
  const cols: number[] = [];
  for (let c = 0; c < grid.cols; c += colStep) cols.push(c);
  const rows: number[] = [];
  for (let r = 0; r < grid.rows; r += rowStep) rows.push(r);
  return (
    <g fontFamily="Cinzel, serif" fontSize={fontSize} fill="#e8c46a" fillOpacity={0.85}>
      <rect x={-margin} y={-margin} width={w + margin} height={margin} fill="#1a120b" />
      <rect x={-margin} y={0} width={margin} height={h} fill="#1a120b" />
      {cols.map((c) => (
        <text key={`c${c}`} x={c * grid.cell + grid.cell / 2} y={-margin / 2} textAnchor="middle" dominantBaseline="central">
          {colLabel(c)}
        </text>
      ))}
      {rows.map((r) => (
        <text key={`r${r}`} x={-margin / 2} y={r * grid.cell + grid.cell / 2} textAnchor="middle" dominantBaseline="central">
          {r + 1}
        </text>
      ))}
    </g>
  );
}
