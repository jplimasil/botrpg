import { readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import { renderToStaticMarkup } from "react-dom/server";
import type { CharacterInfo } from "./kit/board/elements/markerUtils.js";
import type { Scenario, ScenarioElement } from "./kit/model/types.js";
import { StaticCellLabels, StaticCoordinates } from "./static/StaticCoordinates.js";
import { StaticElement } from "./static/StaticElement.js";
import { StaticGrid } from "./static/StaticGrid.js";

const MAX_SIDE_PX = 2048;
const MIN_CELL_PX = 24;
const PREFERRED_SIDE_PX = 1200;
const MARGIN_PX = 40;
const MAX_PNG_BYTES = 8 * 1024 * 1024;

const fontDir = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "assets", "fonts");
const fontFiles = readdirSync(fontDir)
  .filter((f) => f.endsWith(".ttf"))
  .map((f) => join(fontDir, f));

export interface RenderedSvg {
  svg: string;
  width: number;
  height: number;
}

/** Escala em pixels por unidade do mundo: legível (≥ 24 px por célula), confortável (~1200 px) e nunca acima de 2048 px. */
function pickScale(mapW: number, mapH: number, cell: number, marginPx: number): number {
  const side = Math.max(mapW, mapH);
  const wanted = Math.max(MIN_CELL_PX / cell, PREFERRED_SIDE_PX / side);
  const first = Math.min(wanted, MAX_SIDE_PX / side);
  // As faixas das coordenadas têm largura fixa em pixels (dos dois lados); reajusta para o total caber no limite.
  return Math.min(first, (MAX_SIDE_PX - 1 - 2 * marginPx) / side);
}

export function renderScenarioSvg(
  scenario: Scenario,
  elements: ScenarioElement[],
  characters: ReadonlyMap<string, CharacterInfo>,
): RenderedSvg {
  const { grid } = scenario;
  const mapW = grid.cols * grid.cell;
  const mapH = grid.rows * grid.cell;
  const marginPx = grid.showCoords ? MARGIN_PX : 0;
  const scale = pickScale(mapW, mapH, grid.cell, marginPx);
  const margin = marginPx / scale;
  const unitsW = mapW + 2 * margin;
  const unitsH = mapH + 2 * margin;
  const width = Math.round(unitsW * scale);
  const height = Math.round(unitsH * scale);
  const ordered = [...elements].sort((a, b) => a.z - b.z);

  const svg = renderToStaticMarkup(
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox={`${-margin} ${-margin} ${unitsW} ${unitsH}`}
    >
      <rect x={-margin} y={-margin} width={unitsW} height={unitsH} fill="#0d0905" />
      <StaticGrid grid={grid} lineWidth={1 / scale} />
      {grid.showCoords ? <StaticCellLabels grid={grid} scale={scale} /> : null}
      {ordered.map((el) => (
        <StaticElement
          key={el.id}
          el={el}
          grid={grid}
          character={el.type === "marker" && el.characterId ? characters.get(el.characterId) : undefined}
        />
      ))}
      {grid.showCoords ? <StaticCoordinates grid={grid} scale={scale} margin={margin} /> : null}
    </svg>,
  );
  return { svg, width, height };
}

export function renderScenarioPng(svg: string, width: number): Buffer {
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: Math.max(1, Math.round(width)) },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "EB Garamond" },
  });
  return resvg.render().asPng();
}

/** SVG → PNG, reduzindo a largura em 25% (até 2 vezes) se o arquivo passar de 8 MB. */
export function renderScenario(
  scenario: Scenario,
  elements: ScenarioElement[],
  characters: ReadonlyMap<string, CharacterInfo>,
): Buffer {
  const { svg, width } = renderScenarioSvg(scenario, elements, characters);
  let w = width;
  let png = renderScenarioPng(svg, w);
  for (let i = 0; i < 2 && png.length >= MAX_PNG_BYTES; i++) {
    w = Math.round(w * 0.75);
    png = renderScenarioPng(svg, w);
  }
  return png;
}
