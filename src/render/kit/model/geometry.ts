// Copiado de necromancer-interactive-grimoire (src/features/scenario/model/geometry.ts) — não editar; rode npm run sync-kit
import type {
  Box,
  GridConfig,
  LineGeometry,
  Point,
  ScenarioElement,
  ShapeElement,
  TextElement,
} from "./types.js";

export function colLabel(index: number): string {
  let n = Math.floor(index);
  let out = "";
  do {
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return out;
}

export function cellAt(p: Point, grid: GridConfig): { col: number; row: number } | null {
  if (p.x < 0 || p.y < 0) return null;
  const col = Math.floor(p.x / grid.cell);
  const row = Math.floor(p.y / grid.cell);
  if (col >= grid.cols || row >= grid.rows) return null;
  return { col, row };
}

export function cellName(p: Point, grid: GridConfig): string | null {
  const c = cellAt(p, grid);
  return c ? `${colLabel(c.col)}${c.row + 1}` : null;
}

export function snapPoint(p: Point, grid: GridConfig, mode: "center" | "corner"): Point {
  const c = grid.cell;
  if (mode === "center") {
    return { x: Math.floor(p.x / c) * c + c / 2, y: Math.floor(p.y / c) * c + c / 2 };
  }
  return { x: Math.round(p.x / c) * c, y: Math.round(p.y / c) * c };
}

export function normalizeBox(a: Point, b: Point): Box {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  };
}

export function mapBounds(grid: GridConfig): Box {
  return { x: 0, y: 0, w: grid.cols * grid.cell, h: grid.rows * grid.cell };
}

function isLineShape(el: ShapeElement): boolean {
  return el.style.kind === "line" || el.style.kind === "arrow";
}

function textBox(el: TextElement): Box {
  const lines = el.style.text.split("\n");
  const longest = lines.reduce((m, l) => Math.max(m, l.length), 0);
  const size = el.style.size;
  return {
    x: el.geometry.x,
    y: el.geometry.y,
    w: 0.6 * size * longest,
    h: 1.3 * size * lines.length,
  };
}

export function elementBounds(el: ScenarioElement, grid: GridConfig): Box {
  switch (el.type) {
    case "marker": {
      const s = el.style.size * grid.cell;
      return { x: el.geometry.x - s / 2, y: el.geometry.y - s / 2, w: s, h: s };
    }
    case "stroke": {
      const pts = el.geometry.points;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let i = 0; i + 1 < pts.length; i += 2) {
        minX = Math.min(minX, pts[i]);
        maxX = Math.max(maxX, pts[i]);
        minY = Math.min(minY, pts[i + 1]);
        maxY = Math.max(maxY, pts[i + 1]);
      }
      if (minX === Infinity) return { x: 0, y: 0, w: 0, h: 0 };
      return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    }
    case "shape":
      if (isLineShape(el)) {
        const l = el.geometry as LineGeometry;
        return normalizeBox({ x: l.x1, y: l.y1 }, { x: l.x2, y: l.y2 });
      }
      return { ...(el.geometry as Box) };
    case "terrain":
      return { ...el.geometry };
    case "text":
      return textBox(el);
  }
}

function distToSegment(p: Point, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((p.x - x1) * dx + (p.y - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (x1 + t * dx), p.y - (y1 + t * dy));
}

function inBox(b: Box, p: Point, tol: number): boolean {
  return p.x >= b.x - tol && p.x <= b.x + b.w + tol && p.y >= b.y - tol && p.y <= b.y + b.h + tol;
}

export function hitTest(el: ScenarioElement, p: Point, tolerance: number, grid: GridConfig): boolean {
  switch (el.type) {
    case "stroke": {
      const pts = el.geometry.points;
      const r = el.style.width / 2 + tolerance;
      if (pts.length === 2) return Math.hypot(p.x - pts[0], p.y - pts[1]) <= r;
      for (let i = 0; i + 3 < pts.length; i += 2) {
        if (distToSegment(p, pts[i], pts[i + 1], pts[i + 2], pts[i + 3]) <= r) return true;
      }
      return false;
    }
    case "shape":
      if (isLineShape(el)) {
        const l = el.geometry as LineGeometry;
        return distToSegment(p, l.x1, l.y1, l.x2, l.y2) <= el.style.strokeWidth / 2 + tolerance;
      }
      return inBox(el.geometry as Box, p, tolerance);
    default:
      return inBox(elementBounds(el, grid), p, tolerance);
  }
}

export function translateElement<T extends ScenarioElement>(el: T, dx: number, dy: number): T {
  const e: ScenarioElement = el;
  switch (e.type) {
    case "marker":
    case "text":
      return { ...e, geometry: { x: e.geometry.x + dx, y: e.geometry.y + dy } } as T;
    case "stroke":
      return {
        ...e,
        geometry: { points: e.geometry.points.map((v, i) => v + (i % 2 === 0 ? dx : dy)) },
      } as T;
    case "terrain":
      return { ...e, geometry: { ...e.geometry, x: e.geometry.x + dx, y: e.geometry.y + dy } } as T;
    case "shape": {
      const g = e.geometry;
      if ("x1" in g) {
        return {
          ...e,
          geometry: { x1: g.x1 + dx, y1: g.y1 + dy, x2: g.x2 + dx, y2: g.y2 + dy },
        } as T;
      }
      return { ...e, geometry: { ...g, x: g.x + dx, y: g.y + dy } } as T;
    }
  }
}

/** Ramer-Douglas-Peucker iterativo; se ainda passar de maxPoints, reamostra uniformemente. */
export function simplifyPoints(points: number[], tolerance: number, maxPoints: number): number[] {
  const n = Math.floor(points.length / 2);
  if (n <= 2) return points.slice(0, n * 2);
  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;
  const stack: [number, number][] = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop() as [number, number];
    let maxD = -1;
    let idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = distToSegment(
        { x: points[i * 2], y: points[i * 2 + 1] },
        points[a * 2],
        points[a * 2 + 1],
        points[b * 2],
        points[b * 2 + 1],
      );
      if (d > maxD) {
        maxD = d;
        idx = i;
      }
    }
    if (idx >= 0 && maxD > tolerance) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  let out: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(points[i * 2], points[i * 2 + 1]);
  const m = out.length / 2;
  if (m > maxPoints && maxPoints >= 2) {
    const res: number[] = [];
    for (let k = 0; k < maxPoints; k++) {
      const i = Math.round((k * (m - 1)) / (maxPoints - 1));
      res.push(out[i * 2], out[i * 2 + 1]);
    }
    out = res;
  }
  return out;
}
