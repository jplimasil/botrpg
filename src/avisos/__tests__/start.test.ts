import type { Client } from "discord.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** O que cada escuta do Firestore recebe, para o teste simular mudanças no Grimório. */
const escutas = vi.hoisted(() => new Map<string, { map: (id: string, d: object) => unknown; on: (l: unknown[]) => void }>());
vi.mock("../../firebase.js", () => ({
  db: { batch: () => ({ update: () => {}, commit: async () => {} }), collection: () => ({ doc: () => ({}) }), doc: () => ({}) },
}));
vi.mock("../listen.js", () => ({
  listenCollection: (nome: string, map: never, on: never) => {
    escutas.set(nome, { map, on });
    return () => {};
  },
  listenQuery: () => () => {},
}));

import { startFichas, startMissoes } from "../start.js";

const muda = (nome: string, id: string, d: object) => {
  const e = escutas.get(nome)!;
  e.on([e.map(id, d)]);
};

describe("canal de cada aviso", () => {
  const enviados: [string, string][] = [];
  const client = {
    channels: {
      fetch: async (id: string) => ({
        name: id,
        isSendable: () => true,
        send: async ({ content, embeds = [] }: { content: string; embeds?: unknown[] }) => void enviados.push([id, content + embeds.map((e) => JSON.stringify(e)).join("")]),
      }),
    },
  } as unknown as Client<true>;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "log").mockImplementation(() => {});
    enviados.length = 0;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("queda vai para o canal geral, sem repetir no das fichas", async () => {
    await startFichas(client, "ficha", "status", "geral");
    muda("characters", "aya", { name: "Aya", ownerId: "u", hp: { current: 50, max: 100 } });
    muda("characters", "aya", { name: "Aya", ownerId: "u", hp: { current: 0, max: 100 } });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(enviados).toEqual([["geral", "☠️ **Aya** caiu (0 de vida)"]]);
  });

  it("ficha, status e missão vão cada um para o seu canal", async () => {
    await startFichas(client, "ficha", "status", "geral");
    await startMissoes(client, "missoes");

    muda("characters", "aya", { name: "Aya", level: 61 });
    muda("characters", "aya", { name: "Aya", level: 62 });
    const forca = (value: number) => ({ requisitos: [{ id: 1, name: "Força", value }], rolagem: [] });
    muda("characterStatus", "aya", forca(49));
    muda("characterStatus", "aya", forca(50));
    muda("missoes", "m1", { titulo: "Caçada" });
    await vi.advanceTimersByTimeAsync(60_000);

    expect(enviados.map(([canal]) => canal).sort()).toEqual(["ficha", "missoes", "status"]);
    expect(enviados.find(([c]) => c === "ficha")![1]).toContain("subiu para o nível 62");
    expect(enviados.find(([c]) => c === "missoes")![1]).toContain("Caçada");
    expect(enviados.find(([c]) => c === "status")![1]).toContain("🔓 **Aya** liberou");
  });
});
