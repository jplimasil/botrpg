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
};
export const DEFAULT_GRID = {
    cols: 30,
    rows: 20,
    cell: 64,
    scale: null,
    showCoords: true,
};
export const PALETTE = [
    { label: "Aliados", color: "#2f6fd6" },
    { label: "Inimigos", color: "#c0392b" },
    { label: "Seguro/Cura", color: "#3f9d5a" },
    { label: "Objetivo", color: "#e8c46a" },
    { label: "Magia", color: "#8e6bd6" },
    { label: "Branco", color: "#f2efe8" },
    { label: "Preto", color: "#111111" },
];
export const TERRAIN_PRESETS = {
    agua: { label: "Água", color: "#2f6fb0", opacity: 0.38 },
    fogo: { label: "Fogo", color: "#d2501e", opacity: 0.35 },
    floresta: { label: "Floresta", color: "#2f6b2f", opacity: 0.35 },
    lama: { label: "Lama", color: "#6b4a2a", opacity: 0.4 },
    gelo: { label: "Gelo", color: "#9fd3e6", opacity: 0.4 },
    veneno: { label: "Veneno", color: "#6fbf3a", opacity: 0.35 },
    perigo: { label: "Perigo", color: "#c0392b", opacity: 0.3 },
    magia: { label: "Zona mágica", color: "#8e6bd6", opacity: 0.28 },
};
export const MARKER_SIZES = [0.5, 1, 2, 3, 4, 6];
