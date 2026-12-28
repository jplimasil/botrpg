import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Pergaminho com grão, grade em linhas reais e moldura dourada, em coordenadas do mundo. */
export function StaticGrid({ grid, lineWidth }) {
    const w = grid.cols * grid.cell;
    const h = grid.rows * grid.cell;
    let d = "";
    for (let c = 0; c <= grid.cols; c++)
        d += `M ${c * grid.cell} 0 V ${h} `;
    for (let r = 0; r <= grid.rows; r++)
        d += `M 0 ${r * grid.cell} H ${w} `;
    return (_jsxs("g", { children: [_jsxs("defs", { children: [_jsxs("radialGradient", { id: "parch", cx: "50%", cy: "45%", r: "75%", children: [_jsx("stop", { offset: "0", stopColor: "#cdb98f" }), _jsx("stop", { offset: "0.7", stopColor: "#a88e62" }), _jsx("stop", { offset: "1", stopColor: "#6b5534" })] }), _jsxs("filter", { id: "grain", x: "0", y: "0", width: "100%", height: "100%", children: [_jsx("feTurbulence", { type: "fractalNoise", baseFrequency: "0.8", numOctaves: 2, seed: 7 }), _jsx("feColorMatrix", { type: "matrix", values: "0 0 0 0 0.22  0 0 0 0 0.16  0 0 0 0 0.1  0.28 0 0 0 0" })] })] }), _jsx("rect", { x: 0, y: 0, width: w, height: h, fill: "url(#parch)" }), _jsx("rect", { x: 0, y: 0, width: w, height: h, filter: "url(#grain)" }), _jsx("path", { "data-grid": "", d: d.trim(), fill: "none", stroke: "#3a2a1c", strokeOpacity: 0.35, strokeWidth: lineWidth }), _jsx("rect", { x: 0, y: 0, width: w, height: h, fill: "none", stroke: "#8a6a32", strokeWidth: lineWidth * 2 })] }));
}
