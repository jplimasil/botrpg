import { jsx as _jsx } from "react/jsx-runtime";
export function StrokeView({ el }) {
    const p = el.geometry.points;
    const { color, width, opacity } = el.style;
    if (p.length < 2)
        return null;
    if (p.length === 2) {
        return _jsx("circle", { cx: p[0], cy: p[1], r: width / 2, fill: color, opacity: opacity });
    }
    let d = `M ${p[0]} ${p[1]}`;
    for (let i = 2; i + 1 < p.length; i += 2)
        d += ` L ${p[i]} ${p[i + 1]}`;
    return (_jsx("path", { d: d, fill: "none", stroke: color, strokeWidth: width, strokeOpacity: opacity, strokeLinecap: "round", strokeLinejoin: "round" }));
}
