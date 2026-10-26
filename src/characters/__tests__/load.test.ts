import { beforeEach, describe, expect, it, vi } from "vitest";

const docsByPath = new Map<string, Array<{ id: string; data: () => unknown }>>();
const docByPath = new Map<string, { exists: () => boolean; data: () => unknown }>();
let offline = false;
const missing = { exists: () => false, data: () => undefined };
const unavailable = () => Promise.reject(Object.assign(new Error("Failed to get document from server"), { code: "unavailable" }));

vi.mock("firebase/firestore", () => ({
  collection: (_db: unknown, ...parts: string[]) => parts.join("/"),
  doc: (_db: unknown, ...parts: string[]) => parts.join("/"),
  getDocsFromServer: async (path: string) => (offline ? unavailable() : { docs: docsByPath.get(path) ?? [] }),
  getDocFromServer: async (path: string) => (offline ? unavailable() : (docByPath.get(path) ?? missing)),
}));
vi.mock("../../firebase.js", () => ({ db: {} }));

const { listCharacters, loadStatus } = await import("../load.js");

beforeEach(() => {
  docsByPath.clear();
  docByPath.clear();
  offline = false;
});

describe("characters/load", () => {
  it("lista as fichas normalizadas como no site (atual limitado ao máximo)", async () => {
    docsByPath.set("characters", [
      { id: "p1", data: () => ({ name: "Preccis", level: 666, hp: { max: 16494949, current: 1539787040 } }) },
      { id: "p2", data: () => ({ name: "" }) },
    ]);
    const list = await listCharacters();
    expect(list.map((c) => [c.id, c.name])).toEqual([["p1", "Preccis"], ["p2", "Sem nome"]]);
    expect(list[0].hp).toEqual({ current: 16494949, max: 16494949 });
    expect(list[0].spells).toEqual([]);
  });

  it("status ausente devolve null; presente vem normalizado", async () => {
    expect(await loadStatus("p1")).toBeNull();
    docByPath.set("characterStatus/p1", {
      exists: () => true,
      data: () => ({ requisitos: [{ id: 1, name: "Força", value: 37, description: "x" }], rolagem: [] }),
    });
    expect(await loadStatus("p1")).toEqual({ requisitos: [{ id: 1, name: "Força", value: 37, description: "x" }], rolagem: [] });
  });

  it("sem conexão falha em vez de responder vazio", async () => {
    offline = true;
    await expect(listCharacters()).rejects.toThrow();
    await expect(loadStatus("p1")).rejects.toThrow();
  });
});
