import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";

const docsByPath = new Map<string, Array<{ id: string; data: () => unknown }>>();
const docByPath = new Map<string, { exists: boolean; data: () => unknown }>();

let offline = false;
const missing = { exists: false, data: () => undefined };
const unavailable = () => Promise.reject(Object.assign(new Error("Failed to get documents from server"), { code: "unavailable" }));
// Admin SDK: sempre lê do servidor (não há cache local); sem rede, a leitura falha.
vi.mock("../../firebase.js", () => ({
  db: {
    collection: (path: string) => ({ get: async () => (offline ? unavailable() : { docs: docsByPath.get(path) ?? [] }) }),
    doc: (path: string) => ({ get: async () => (offline ? unavailable() : (docByPath.get(path) ?? missing)) }),
  },
}));

const { listScenarios, loadScenarioData } = await import("../load.js");

const grid = { cols: 10, rows: 8, cell: 64, scale: null, showCoords: true };

beforeEach(() => {
  docsByPath.clear();
  docByPath.clear();
  offline = false;
});

describe("load", () => {
  it("lista só cenários válidos", async () => {
    docsByPath.set("scenarios", [
      { id: "s1", data: () => ({ name: "Taverna", grid, elementCount: 0, rev: 1 }) },
      { id: "s2", data: () => ({ bogus: true }) },
    ]);
    const list = await listScenarios();
    expect(list.map((s) => s.name)).toEqual(["Taverna"]);
  });

  it("carrega elementos válidos e personagens com retrato seguro", async () => {
    docsByPath.set("scenarios/s1/elements", [
      { id: "m1", data: () => ({ type: "marker", z: 1, rev: 1, updatedBy: "x", geometry: { x: 1, y: 1 }, style: { shape: "circle", size: 1, fill: "#2f6fd6", stroke: "#111111", strokeWidth: 2 }, characterId: "c1" }) },
      { id: "m2", data: () => ({ type: "marker", z: 1, rev: 1, updatedBy: "x", geometry: { x: 1, y: 1 }, style: { shape: "circle", size: 1, fill: "#2f6fd6", stroke: "#111111", strokeWidth: 2 }, characterId: "c2" }) },
      { id: "bad", data: () => ({ type: "laser" }) },
    ]);
    docByPath.set("characters/c1", { exists: true, data: () => ({ name: "Akira", retrato: "https://evil.example/x.png" }) });
    const r = await loadScenarioData({ id: "s1", name: "T", grid, elementCount: 2, rev: 1 });
    expect(r.elements.map((e) => e.id).sort()).toEqual(["m1", "m2"]);
    expect(r.characters.get("c1")).toEqual({ name: "Akira", retrato: undefined });
    expect(r.characters.has("c2")).toBe(false);
  });

  it("sem conexão falha em vez de fingir que não há cenários nem elementos", async () => {
    docsByPath.set("scenarios", [{ id: "s1", data: () => ({ name: "Taverna", grid, elementCount: 0, rev: 1 }) }]);
    offline = true;
    await expect(listScenarios()).rejects.toThrow();
    await expect(loadScenarioData({ id: "s1", name: "Taverna", grid, elementCount: 3, rev: 1 })).rejects.toThrow();
  });

  it("converte retrato WebP para PNG (o resvg não desenha WebP)", async () => {
    const webp = await sharp({ create: { width: 4, height: 4, channels: 3, background: "#ff0000" } }).webp().toBuffer();
    docsByPath.set("scenarios/s1/elements", [
      { id: "m1", data: () => ({ type: "marker", z: 1, rev: 1, updatedBy: "x", geometry: { x: 1, y: 1 }, style: { shape: "circle", size: 1, fill: "#2f6fd6", stroke: "#111111", strokeWidth: 2 }, characterId: "c1" }) },
    ]);
    docByPath.set("characters/c1", { exists: true, data: () => ({ name: "Aya", retrato: `data:image/webp;base64,${webp.toString("base64")}` }) });
    const r = await loadScenarioData({ id: "s1", name: "T", grid, elementCount: 1, rev: 1 });
    expect(r.characters.get("c1")?.retrato?.startsWith("data:image/png;base64,")).toBe(true);
  });
});
