import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { markerPath, safeId } from "./markerUtils.js";
export function MarkerView({ el, grid, character }) {
    const { shape, size, fill, stroke, strokeWidth, label } = el.style;
    const s = size * grid.cell;
    const r = s / 2;
    const d = markerPath(shape, r);
    const portrait = character?.retrato?.startsWith("data:image/") ? character.retrato : undefined;
    const clipId = `clip-${safeId(el.id)}`;
    const initial = character ? (Array.from(character.name.trim())[0]?.toUpperCase() ?? "?") : "";
    const text = character ? (portrait ? "" : initial) : label;
    const fontSize = Math.max(8, s * 0.32);
    return (_jsxs("g", { transform: `translate(${el.geometry.x} ${el.geometry.y})`, children: [_jsx("path", { d: d, fill: fill, stroke: stroke, strokeWidth: strokeWidth, strokeLinejoin: "round" }), portrait ? (_jsxs(_Fragment, { children: [_jsx("clipPath", { id: clipId, children: _jsx("path", { d: d }) }), _jsx("image", { href: portrait, x: -r, y: -r, width: s, height: s, preserveAspectRatio: "xMidYMid slice", clipPath: `url(#${clipId})` })] })) : null, character ? _jsx("path", { d: d, fill: "none", stroke: "#e8c46a", strokeWidth: 3, strokeLinejoin: "round" }) : null, text ? (_jsx("text", { textAnchor: "middle", dominantBaseline: "central", fontFamily: "Cinzel, serif", fontWeight: 600, fontSize: fontSize, fill: "#ffffff", stroke: "#0d0905", strokeWidth: fontSize * 0.18, paintOrder: "stroke", pointerEvents: "none", children: text })) : null] }));
}
