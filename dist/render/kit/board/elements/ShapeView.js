import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function ShapeView({ el }) {
    const { kind, stroke, strokeWidth, fill, fillOpacity } = el.style;
    if (kind === "line" || kind === "arrow") {
        const g = el.geometry;
        const head = Math.max(8, strokeWidth * 4);
        const dx = g.x2 - g.x1;
        const dy = g.y2 - g.y1;
        const len = Math.hypot(dx, dy) || 1;
        // Recua o fim da haste para a ponta nao ficar achatada sob o traco.
        const cut = kind === "arrow" ? Math.min(head * 0.8, len) : 0;
        const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
        return (_jsxs("g", { children: [_jsx("line", { x1: g.x1, y1: g.y1, x2: g.x2 - (dx / len) * cut, y2: g.y2 - (dy / len) * cut, stroke: stroke, strokeWidth: strokeWidth, strokeLinecap: "round" }), kind === "arrow" ? (_jsx("path", { d: `M 0 0 L ${-head} ${-head * 0.5} L ${-head} ${head * 0.5} Z`, transform: `translate(${g.x2} ${g.y2}) rotate(${ang})`, fill: stroke, stroke: stroke, strokeWidth: 1, strokeLinejoin: "round" })) : null] }));
    }
    const common = {
        stroke,
        strokeWidth,
        strokeLinejoin: "round",
        fill: fill ?? "none",
        fillOpacity: fill ? fillOpacity : undefined,
    };
    const b = el.geometry;
    if (kind === "rect")
        return _jsx("rect", { x: b.x, y: b.y, width: b.w, height: b.h, ...common });
    if (kind === "ellipse") {
        return _jsx("ellipse", { cx: b.x + b.w / 2, cy: b.y + b.h / 2, rx: b.w / 2, ry: b.h / 2, ...common });
    }
    return _jsx("path", { d: `M ${b.x + b.w / 2} ${b.y} L ${b.x + b.w} ${b.y + b.h} L ${b.x} ${b.y + b.h} Z`, ...common });
}
