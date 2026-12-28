import { jsx as _jsx } from "react/jsx-runtime";
import { MarkerView } from "../kit/board/elements/MarkerView.js";
import { ShapeView } from "../kit/board/elements/ShapeView.js";
import { StrokeView } from "../kit/board/elements/StrokeView.js";
import { TerrainView } from "../kit/board/elements/TerrainView.js";
import { TextView } from "../kit/board/elements/TextView.js";
/** Mesma escolha de peça do ElementView do Grimório, sem seleção nem animação. */
export function StaticElement({ el, grid, character }) {
    let body;
    switch (el.type) {
        case "marker":
            body = _jsx(MarkerView, { el: el, grid: grid, character: character });
            break;
        case "stroke":
            body = _jsx(StrokeView, { el: el });
            break;
        case "shape":
            body = _jsx(ShapeView, { el: el });
            break;
        case "terrain":
            body = _jsx(TerrainView, { el: el });
            break;
        case "text":
            body = _jsx(TextView, { el: el, grid: grid });
            break;
    }
    return _jsx("g", { "data-element-id": el.id, children: body });
}
