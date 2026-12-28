import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Copiado de necromancer-interactive-grimoire (src/features/scenario/board/elements/TextView.tsx) — não editar; rode npm run sync-kit
import { elementBounds } from "../../model/geometry.js";
export function TextView({ el, grid }) {
    const { text, size, color, background } = el.style;
    const { x, y } = el.geometry;
    const lines = text.split("\n");
    const b = elementBounds(el, grid);
    return (_jsxs("g", { children: [background ? (_jsx("rect", { x: b.x - 4, y: b.y - 4, width: b.w + 8, height: b.h + 8, rx: 3, fill: background, fillOpacity: 0.9 })) : null, _jsx("text", { x: x, y: y, dominantBaseline: "hanging", fontFamily: "Cinzel, serif", fontSize: size, fill: color, children: lines.map((line, i) => (_jsx("tspan", { x: x, dy: i === 0 ? 0 : size * 1.3, children: line === "" ? " " : line }, i))) })] }));
}
