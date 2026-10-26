import { colLabel } from "../kit/model/geometry.js";
import type { GridConfig } from "../kit/model/types.js";

interface Props {
  grid: GridConfig;
  /** Pixels por unidade do mundo na imagem final. */
  scale: number;
  /** Largura da faixa de coordenadas, em unidades do mundo. */
  margin: number;
}

const BAND = "#1a120b";
const GOLD = "#f0d48a";
const EDGE_FONT_PX = 22;

/** Letras das colunas em cima e embaixo, números das linhas dos dois lados; espaçados quando as células ficam pequenas. */
export function StaticCoordinates({ grid, scale, margin }: Props) {
  const cellPx = grid.cell * scale;
  const colStep = Math.max(1, Math.ceil(36 / cellPx));
  const rowStep = Math.max(1, Math.ceil(26 / cellPx));
  const w = grid.cols * grid.cell;
  const h = grid.rows * grid.cell;
  const cols: number[] = [];
  for (let c = 0; c < grid.cols; c += colStep) cols.push(c);
  const rows: number[] = [];
  for (let r = 0; r < grid.rows; r += rowStep) rows.push(r);
  const mid = (i: number) => i * grid.cell + grid.cell / 2;
  return (
    <g fontFamily="Cinzel, serif" fontSize={EDGE_FONT_PX / scale} fill={GOLD} textAnchor="middle" dominantBaseline="central">
      <rect x={-margin} y={-margin} width={w + 2 * margin} height={margin} fill={BAND} />
      <rect x={-margin} y={h} width={w + 2 * margin} height={margin} fill={BAND} />
      <rect x={-margin} y={0} width={margin} height={h} fill={BAND} />
      <rect x={w} y={0} width={margin} height={h} fill={BAND} />
      {cols.map((c) => (
        <g key={`c${c}`}>
          <text x={mid(c)} y={-margin / 2}>{colLabel(c)}</text>
          <text x={mid(c)} y={h + margin / 2}>{colLabel(c)}</text>
        </g>
      ))}
      {rows.map((r) => (
        <g key={`r${r}`}>
          <text x={-margin / 2} y={mid(r)}>{r + 1}</text>
          <text x={w + margin / 2} y={mid(r)}>{r + 1}</text>
        </g>
      ))}
    </g>
  );
}

/** Menor célula (em px) em que a coordenada interna ainda é legível. */
const MIN_CELL_LABEL_PX = 36;

/** Coordenada discreta (A1, B1…) no canto de cada célula, desenhada por baixo das peças. */
export function StaticCellLabels({ grid, scale }: Omit<Props, "margin">) {
  const cellPx = grid.cell * scale;
  if (cellPx < MIN_CELL_LABEL_PX) return null;
  const fontPx = Math.min(18, Math.max(11, cellPx * 0.26));
  const pad = 3 / scale;
  const labels = [];
  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      labels.push(
        <text key={`${c}-${r}`} data-cell-label="" x={c * grid.cell + pad} y={r * grid.cell + pad}>
          {`${colLabel(c)}${r + 1}`}
        </text>,
      );
    }
  }
  return (
    <g fontFamily="Cinzel, serif" fontSize={fontPx / scale} fill="#2a1d12" fillOpacity={0.72} dominantBaseline="hanging">
      {labels}
    </g>
  );
}
