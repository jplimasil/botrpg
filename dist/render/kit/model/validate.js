// Copiado de necromancer-interactive-grimoire (src/features/scenario/model/validate.ts) — não editar; rode npm run sync-kit
import { DEFAULT_GRID, LIMITS, } from "./types.js";
const HEX = /^#[0-9a-fA-F]{6}$/;
const MARKER_SHAPES = ["circle", "square", "triangle", "diamond", "hexagon", "star"];
const SHAPE_KINDS = ["line", "arrow", "rect", "ellipse", "triangle"];
const TERRAIN_KEYS = [
    "agua", "fogo", "floresta", "lama", "gelo", "veneno", "perigo", "magia", "custom",
];
export function isHexColor(v) {
    return typeof v === "string" && HEX.test(v);
}
function isRec(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
}
function isNum(v) {
    return typeof v === "number" && Number.isFinite(v);
}
function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
}
/** Número finito limitado a [min, max]; senão `fallback`. */
function num(v, min, max, fallback) {
    return isNum(v) ? clamp(v, min, max) : fallback;
}
function coord(v) {
    return isNum(v) ? clamp(v, LIMITS.coordMin, LIMITS.coordMax) : null;
}
/** Milissegundos a partir de número ou objeto estilo Timestamp; senão undefined. */
function toMillis(v) {
    if (isNum(v))
        return v;
    if (isRec(v)) {
        if (typeof v.toMillis === "function") {
            try {
                const ms = v.toMillis();
                if (isNum(ms))
                    return ms;
            }
            catch {
                return undefined;
            }
        }
        if (isNum(v.seconds)) {
            const ns = isNum(v.nanoseconds) ? v.nanoseconds : 0;
            return v.seconds * 1000 + Math.floor(ns / 1e6);
        }
    }
    return undefined;
}
function str(v, max) {
    return typeof v === "string" ? v.slice(0, max) : undefined;
}
function readBox(g) {
    const x = coord(g.x);
    const y = coord(g.y);
    const span = LIMITS.coordMax - LIMITS.coordMin;
    const w = isNum(g.w) ? clamp(g.w, 0, span) : null;
    const h = isNum(g.h) ? clamp(g.h, 0, span) : null;
    if (x === null || y === null || w === null || h === null)
        return null;
    return { x, y, w, h };
}
/** Valida/normaliza dado vindo da rede. Nunca lança. */
export function validateElement(raw) {
    try {
        return parseElement(raw);
    }
    catch {
        return null;
    }
}
function parseElement(raw) {
    if (!isRec(raw))
        return null;
    const id = raw.id;
    if (typeof id !== "string" || id.length === 0 || id.length > 64)
        return null;
    const rev = raw.rev;
    if (typeof rev !== "number" || !Number.isInteger(rev) || rev < 1)
        return null;
    if (!isNum(raw.z))
        return null;
    const base = {
        id,
        z: raw.z,
        rev,
        updatedBy: typeof raw.updatedBy === "string" ? raw.updatedBy.slice(0, 64) : "",
    };
    const createdAt = toMillis(raw.createdAt);
    const updatedAt = toMillis(raw.updatedAt);
    if (createdAt !== undefined)
        base.createdAt = createdAt;
    if (updatedAt !== undefined)
        base.updatedAt = updatedAt;
    const g = raw.geometry;
    const s = raw.style;
    if (!isRec(g) || !isRec(s))
        return null;
    switch (raw.type) {
        case "marker": {
            const x = coord(g.x);
            const y = coord(g.y);
            if (x === null || y === null)
                return null;
            if (!MARKER_SHAPES.includes(s.shape))
                return null;
            if (!isHexColor(s.fill) || !isHexColor(s.stroke))
                return null;
            const style = {
                shape: s.shape,
                size: num(s.size, 0.5, 6, 1),
                fill: s.fill,
                stroke: s.stroke,
                strokeWidth: num(s.strokeWidth, 0, 8, 2),
            };
            const label = str(s.label, LIMITS.maxLabel);
            if (label !== undefined)
                style.label = label;
            const name = str(s.name, LIMITS.maxName);
            if (name !== undefined)
                style.name = name;
            const el = { ...base, type: "marker", geometry: { x, y }, style };
            if (typeof raw.characterId === "string" && raw.characterId.length > 0) {
                el.characterId = raw.characterId.slice(0, 128);
            }
            return el;
        }
        case "stroke": {
            const pts = g.points;
            if (!Array.isArray(pts) || pts.length < 2 || pts.length % 2 !== 0)
                return null;
            if (pts.length > LIMITS.maxStrokePoints * 2)
                return null;
            const points = [];
            for (const p of pts) {
                const c = coord(p);
                if (c === null)
                    return null;
                points.push(c);
            }
            if (!isHexColor(s.color))
                return null;
            return {
                ...base,
                type: "stroke",
                geometry: { points },
                style: {
                    color: s.color,
                    width: num(s.width, 1, 40, 4),
                    opacity: num(s.opacity, 0.1, 1, 1),
                },
            };
        }
        case "shape": {
            if (!SHAPE_KINDS.includes(s.kind))
                return null;
            const kind = s.kind;
            if (!isHexColor(s.stroke))
                return null;
            const style = {
                kind,
                stroke: s.stroke,
                strokeWidth: num(s.strokeWidth, 1, 20, 3),
                fill: isHexColor(s.fill) ? s.fill : null,
                fillOpacity: num(s.fillOpacity, 0, 1, 0.3),
            };
            if (kind === "line" || kind === "arrow") {
                const x1 = coord(g.x1);
                const y1 = coord(g.y1);
                const x2 = coord(g.x2);
                const y2 = coord(g.y2);
                if (x1 === null || y1 === null || x2 === null || y2 === null)
                    return null;
                return { ...base, type: "shape", geometry: { x1, y1, x2, y2 }, style };
            }
            const box = readBox(g);
            if (!box)
                return null;
            return { ...base, type: "shape", geometry: box, style };
        }
        case "terrain": {
            const box = readBox(g);
            if (!box)
                return null;
            if (!TERRAIN_KEYS.includes(s.preset))
                return null;
            if (!isHexColor(s.color))
                return null;
            const style = {
                preset: s.preset,
                color: s.color,
                opacity: num(s.opacity, 0.1, 0.9, 0.35),
            };
            const label = str(s.label, LIMITS.maxName);
            if (label !== undefined)
                style.label = label;
            return { ...base, type: "terrain", geometry: box, style };
        }
        case "text": {
            const x = coord(g.x);
            const y = coord(g.y);
            if (x === null || y === null)
                return null;
            if (typeof s.text !== "string" || !isHexColor(s.color))
                return null;
            return {
                ...base,
                type: "text",
                geometry: { x, y },
                style: {
                    text: s.text.slice(0, LIMITS.maxText),
                    size: num(s.size, 10, 72, 16),
                    color: s.color,
                    background: isHexColor(s.background) ? s.background : null,
                },
            };
        }
        default:
            return null;
    }
}
export function validateGrid(raw) {
    if (!isRec(raw))
        return { ...DEFAULT_GRID };
    const int = (v, min, max, fb) => isNum(v) ? clamp(Math.round(v), min, max) : fb;
    return {
        cols: int(raw.cols, LIMITS.gridMin, LIMITS.gridMax, DEFAULT_GRID.cols),
        rows: int(raw.rows, LIMITS.gridMin, LIMITS.gridMax, DEFAULT_GRID.rows),
        cell: int(raw.cell, LIMITS.cellMin, LIMITS.cellMax, DEFAULT_GRID.cell),
        scale: isNum(raw.scale) && raw.scale >= 0.5 && raw.scale <= 10 ? raw.scale : null,
        showCoords: typeof raw.showCoords === "boolean" ? raw.showCoords : DEFAULT_GRID.showCoords,
    };
}
export function validateScenario(raw, id) {
    try {
        if (!isRec(raw))
            return null;
        if (typeof id !== "string" || id.length === 0)
            return null;
        if (typeof raw.name !== "string")
            return null;
        const scenario = {
            id,
            name: raw.name.slice(0, LIMITS.maxScenarioName),
            grid: validateGrid(raw.grid),
            elementCount: isNum(raw.elementCount)
                ? clamp(Math.floor(raw.elementCount), 0, LIMITS.maxElements)
                : 0,
            rev: isNum(raw.rev) && Number.isInteger(raw.rev) && raw.rev >= 1 ? raw.rev : 1,
        };
        const createdAt = toMillis(raw.createdAt);
        const updatedAt = toMillis(raw.updatedAt);
        if (createdAt !== undefined)
            scenario.createdAt = createdAt;
        if (updatedAt !== undefined)
            scenario.updatedAt = updatedAt;
        return scenario;
    }
    catch {
        return null;
    }
}
