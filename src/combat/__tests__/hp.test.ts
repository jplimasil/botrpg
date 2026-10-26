import { beforeEach, describe, expect, it, vi } from "vitest";

const docs = new Map<string, Record<string, unknown>>();
const updates: Array<{ path: string; data: unknown }> = [];
let offline = false;

vi.mock("firebase/firestore", () => ({
  doc: (_db: unknown, ...parts: string[]) => parts.join("/"),
  runTransaction: async (_db: unknown, fn: (tx: unknown) => Promise<unknown>) => {
    if (offline) throw Object.assign(new Error("Failed to get document because the client is offline."), { code: "unavailable" });
    const tx = {
      get: async (path: string) => ({ exists: () => docs.has(path), data: () => docs.get(path) }),
      update: (path: string, data: Record<string, unknown>) => {
        updates.push({ path, data });
        docs.set(path, { ...docs.get(path), ...data });
      },
    };
    return fn(tx);
  },
}));
vi.mock("../../firebase.js", () => ({ db: {} }));

const { applyHp } = await import("../hp.js");

beforeEach(() => {
  docs.clear();
  updates.length = 0;
  offline = false;
});

describe("applyHp", () => {
  it("dano diminui a vida e grava só o campo hp", async () => {
    docs.set("characters/v1", { name: "Vagro", hp: { current: 1200, max: 2000 }, notes: "x" });
    expect(await applyHp("v1", -120)).toEqual({ before: 1200, after: 1080, max: 2000 });
    expect(updates).toEqual([{ path: "characters/v1", data: { hp: { current: 1080, max: 2000 } } }]);
    expect(docs.get("characters/v1")?.notes).toBe("x");
  });

  it("limita entre 0 e o máximo, como o site", async () => {
    docs.set("characters/v1", { hp: { current: 30, max: 100 } });
    expect(await applyHp("v1", -500)).toEqual({ before: 30, after: 0, max: 100 });
    expect(await applyHp("v1", 1000)).toEqual({ before: 0, after: 100, max: 100 });
  });

  it("vida salva fora dos limites é normalizada antes de aplicar", async () => {
    docs.set("characters/p1", { hp: { current: 1539787040, max: 16494949 } });
    expect(await applyHp("p1", -1)).toEqual({ before: 16494949, after: 16494948, max: 16494949 });
  });

  it("personagem que sumiu falha sem gravar", async () => {
    await expect(applyHp("nada", -1)).rejects.toThrow("Personagem não existe mais");
    expect(updates).toEqual([]);
  });

  it("sem conexão falha", async () => {
    docs.set("characters/v1", { hp: { current: 10, max: 10 } });
    offline = true;
    await expect(applyHp("v1", -1)).rejects.toThrow();
  });
});
