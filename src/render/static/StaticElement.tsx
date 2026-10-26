import { MarkerView } from "../kit/board/elements/MarkerView.js";
import type { CharacterInfo } from "../kit/board/elements/markerUtils.js";
import { ShapeView } from "../kit/board/elements/ShapeView.js";
import { StrokeView } from "../kit/board/elements/StrokeView.js";
import { TerrainView } from "../kit/board/elements/TerrainView.js";
import { TextView } from "../kit/board/elements/TextView.js";
import type { GridConfig, ScenarioElement } from "../kit/model/types.js";

interface Props {
  el: ScenarioElement;
  grid: GridConfig;
  character?: CharacterInfo;
}

/** Mesma escolha de peça do ElementView do Grimório, sem seleção nem animação. */
export function StaticElement({ el, grid, character }: Props) {
  let body;
  switch (el.type) {
    case "marker":
      body = <MarkerView el={el} grid={grid} character={character} />;
      break;
    case "stroke":
      body = <StrokeView el={el} />;
      break;
    case "shape":
      body = <ShapeView el={el} />;
      break;
    case "terrain":
      body = <TerrainView el={el} />;
      break;
    case "text":
      body = <TextView el={el} grid={grid} />;
      break;
  }
  return <g data-element-id={el.id}>{body}</g>;
}
