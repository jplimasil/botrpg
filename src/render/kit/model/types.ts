// Copiado de necromancer-interactive-grimoire (src/features/scenario/model/types.ts) — não editar; rode npm run sync-kit
export type ElementType = "marker" | "stroke" | "shape" | "terrain" | "text";
export type MarkerShape = "circle" | "square" | "triangle" | "diamond" | "hexagon" | "star";
export type ShapeKind = "line" | "arrow" | "rect" | "ellipse" | "triangle";
export type TerrainPreset =
  | "agua"
  | "fogo"
  | "floresta"
  | "lama"
  | "gelo"
  | "veneno"
  | "perigo"
  | "magia"
  | "custom";

export interface Point {
  x: number;
  y: number;
}
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface LineGeometry {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface ElementBase {
  id: string;
  z: number;
  rev: number;
  updatedBy: string;
  createdAt?: number;
  updatedAt?: number;
}

export interface MarkerElement extends ElementBase {
  type: "marker";
  geometry: Point;
  style: {
    shape: MarkerShape;
    size: number;
    fill: string;
    stroke: string;
    strokeWidth: number;
    label?: string;
    name?: string;
  };
  characterId?: string;
}
export interface StrokeElement extends ElementBase {
  type: "stroke";
  geometry: { points: number[] };
  style: { color: string; width: number; opacity: number };
}
export interface ShapeElement extends ElementBase {
  type: "shape";
  geometry: LineGeometry | Box;
  style: {
    kind: ShapeKind;
    stroke: string;
    strokeWidth: number;
    fill: string | null;
    fillOpacity: number;
  };
}
export interface TerrainElement extends ElementBase {
  type: "terrain";
  geometry: Box;
  style: { preset: TerrainPreset; color: string; opacity: number; label?: string };
}
export interface TextElement extends ElementBase {
  type: "text";
  geometry: Point;
  style: { text: string; size: number; color: string; background: string | null };
}
export type ScenarioElement =
  | MarkerElement
  | StrokeElement
  | ShapeElement
  | TerrainElement
  | TextElement;

export interface GridConfig {
  cols: number;
  rows: number;
  cell: number;
  scale: number | null;
  showCoords: boolean;
}
export interface Scenario {
  id: string;
  name: string;
  grid: GridConfig;
  elementCount: number;
  rev: number;
  createdAt?: number;
  updatedAt?: number;
}

export const LIMITS = {
  maxElements: 2000,
  maxStrokePoints: 1500,
  maxText: 500,
  maxLabel: 3,
  maxName: 40,
  maxScenarioName: 60,
  coordMin: -10000,
  coordMax: 110000,
  gridMin: 5,
  gridMax: 100,
  cellMin: 16,
  cellMax: 256,
} as const;

export const DEFAULT_GRID: GridConfig = {
  cols: 30,
  rows: 20,
  cell: 64,
  scale: null,
  showCoords: true,
};

export const PALETTE: { label: string; color: string }[] = [
  { label: "Aliados", color: "#2f6fd6" },
  { label: "Inimigos", color: "#c0392b" },
  { label: "Seguro/Cura", color: "#3f9d5a" },
  { label: "Objetivo", color: "#e8c46a" },
  { label: "Magia", color: "#8e6bd6" },
  { label: "Branco", color: "#f2efe8" },
  { label: "Preto", color: "#111111" },
];

export const TERRAIN_PRESETS: Record<
  Exclude<TerrainPreset, "custom">,
  { label: string; color: string; opacity: number }
> = {
  agua: { label: "Água", color: "#2f6fb0", opacity: 0.38 },
  fogo: { label: "Fogo", color: "#d2501e", opacity: 0.35 },
  floresta: { label: "Floresta", color: "#2f6b2f", opacity: 0.35 },
  lama: { label: "Lama", color: "#6b4a2a", opacity: 0.4 },
  gelo: { label: "Gelo", color: "#9fd3e6", opacity: 0.4 },
  veneno: { label: "Veneno", color: "#6fbf3a", opacity: 0.35 },
  perigo: { label: "Perigo", color: "#c0392b", opacity: 0.3 },
  magia: { label: "Zona mágica", color: "#8e6bd6", opacity: 0.28 },
};

export const MARKER_SIZES = [0.5, 1, 2, 3, 4, 6] as const;
