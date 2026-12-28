import { describe, expect, it } from "vitest";
import { renderScenario, renderScenarioPng, renderScenarioSvg } from "../renderScenario.js";
import type { Scenario, ScenarioElement } from "../kit/model/types.js";

const RETRATO =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const scenario: Scenario = {
  id: "s1",
  name: "Floresta Sombria",
  grid: { cols: 10, rows: 8, cell: 64, scale: null, showCoords: true },
  elementCount: 5,
  rev: 1,
  updatedAt: Date.now(),
};

const base = { rev: 1, updatedBy: "c" };
const elements: ScenarioElement[] = [
  { ...base, id: "t", type: "text", z: 5, geometry: { x: 100, y: 60 }, style: { text: "Clareira", size: 16, color: "#2a1d12", background: null } },
  { ...base, id: "m", type: "marker", z: 4, geometry: { x: 96, y: 96 }, style: { shape: "circle", size: 1, fill: "#2f6fd6", stroke: "#111111", strokeWidth: 2 }, characterId: "c1" },
  { ...base, id: "p", type: "terrain", z: 1, geometry: { x: 0, y: 256, w: 192, h: 128 }, style: { preset: "perigo", color: "#c0392b", opacity: 0.3 } },
  { ...base, id: "b", type: "stroke", z: 2, geometry: { points: [10, 10, 50, 40, 90, 20] }, style: { color: "#5b1a1a", width: 4, opacity: 1 } },
  { ...base, id: "a", type: "shape", z: 3, geometry: { x1: 200, y1: 100, x2: 330, y2: 160 }, style: { kind: "arrow", stroke: "#1f1f1f", strokeWidth: 3, fill: null, fillOpacity: 0 } },
];
const characters = new Map([["c1", { name: "Akira", retrato: RETRATO }]]);

describe("renderScenarioSvg", () => {
  const { svg, width, height } = renderScenarioSvg(scenario, elements, characters);

  it("gera um SVG completo com uma única grade", () => {
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg.match(/data-grid/g)?.length).toBe(1);
    expect(width).toBeGreaterThan(0);
    expect(height).toBeGreaterThan(0);
  });

  it("escreve as coordenadas na margem", () => {
    expect(svg).toMatch(/>A</);
    expect(svg).toMatch(/>1</);
  });

  it("escreve a coordenada de cada célula (A1…J8), por baixo das peças", () => {
    expect(svg.match(/data-cell-label/g)?.length).toBe(10 * 8);
    expect(svg).toMatch(/>A1</);
    expect(svg).toMatch(/>J8</);
    expect(svg.indexOf("data-cell-label")).toBeLessThan(svg.indexOf("data-element-id"));
  });

  it("repete letras e números nos quatro lados", () => {
    expect(svg.match(/>A</g)?.length).toBe(2);
    expect(svg.match(/>J</g)?.length).toBe(2);
    expect(svg.match(/>1</g)?.length).toBe(2);
    expect(svg.match(/>8</g)?.length).toBe(2);
  });

  it("sem coordenadas quando o cenário as desliga (e sem faixa vazia)", () => {
    const r = renderScenarioSvg({ ...scenario, grid: { ...scenario.grid, showCoords: false } }, [], new Map());
    expect(r.svg).not.toContain("data-cell-label");
    expect(r.svg).not.toMatch(/>A</);
    expect(r.width / r.height).toBeCloseTo(10 / 8, 2);
  });

  it("omite a coordenada dentro da célula quando ela fica pequena demais para ler", () => {
    const big = renderScenarioSvg({ ...scenario, grid: { ...scenario.grid, cols: 100, rows: 100 } }, [], new Map());
    expect(big.svg).not.toContain("data-cell-label");
  });

  it("mostra o retrato do personagem vinculado e a hachura de perigo", () => {
    expect(svg).toContain("<image");
    expect(svg).toContain(RETRATO);
    expect(svg).toContain("hatch-p");
  });

  it("desenha na ordem de z e sem seleção", () => {
    const order = ["data-element-id=\"p\"", "data-element-id=\"b\"", "data-element-id=\"a\"", "data-element-id=\"m\"", "data-element-id=\"t\""].map((s) => svg.indexOf(s));
    expect(order.every((v) => v >= 0)).toBe(true);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
    expect(svg).not.toContain("data-selected");
  });

  it("aceita cenário vazio", () => {
    const r = renderScenarioSvg(scenario, [], new Map());
    expect(r.svg).toContain("data-grid");
  });

  it("limita o lado maior a 2048 px em grade 100x100", () => {
    const big = renderScenarioSvg({ ...scenario, grid: { ...scenario.grid, cols: 100, rows: 100 } }, [], new Map());
    expect(Math.max(big.width, big.height)).toBeLessThanOrEqual(2048);
  });

  it("garante pelo menos 24 px por célula quando cabe", () => {
    const small = renderScenarioSvg({ ...scenario, grid: { ...scenario.grid, cols: 5, rows: 5, cell: 16 } }, [], new Map());
    expect(small.width).toBeGreaterThanOrEqual(5 * 24);
  });
});

describe("renderScenarioPng", () => {
  it("gera um PNG real abaixo de 8 MB", () => {
    const png = renderScenario(scenario, elements, characters);
    expect(png.subarray(0, 4).toString("binary")).toBe("\x89PNG");
    expect(png.length).toBeLessThan(8 * 1024 * 1024);
    const { svg, width } = renderScenarioSvg(scenario, elements, characters);
    expect(renderScenarioPng(svg, width).length).toBeGreaterThan(1000);
    // Desenhar o PNG de verdade leva uns 6 s neste PC.
  }, 20_000);
});
