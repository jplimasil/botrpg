import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { safeId } from "./markerUtils.js";
export function TerrainView({ el }) {
    const { x, y, w, h } = el.geometry;
    const { preset, color, opacity, label } = el.style;
    const hatchId = `hatch-${safeId(el.id)}`;
    return (_jsxs("g", { children: [preset === "perigo" ? (_jsx("defs", { children: _jsx("pattern", { id: hatchId, width: 12, height: 12, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)", children: _jsx("line", { x1: 0, y1: 0, x2: 0, y2: 12, stroke: color, strokeWidth: 4, strokeOpacity: Math.min(1, opacity + 0.35) }) }) })) : null, _jsx("rect", { x: x, y: y, width: w, height: h, fill: color, fillOpacity: opacity }), preset === "perigo" ? _jsx("rect", { x: x, y: y, width: w, height: h, fill: `url(#${hatchId})` }) : null, preset === "magia" ? (_jsx("rect", { x: x, y: y, width: w, height: h, fill: "none", stroke: color, strokeWidth: 2, strokeDasharray: "8 6", vectorEffect: "non-scaling-stroke" })) : null, label ? (_jsx("text", { x: x + 6, y: y + 6, dominantBaseline: "hanging", fontFamily: "Cinzel, serif", fontSize: 14, fill: "#2a1d12", pointerEvents: "none", children: label })) : null] }));
}
