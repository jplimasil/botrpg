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
        send: async ({ content }: { content: string }) => void enviados.push([id, content]),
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

  it("ficha vai para o canal das fichas e missão para o dos avisos", async () => {
    await startFichas(client, "ficha");
    await startMissoes(client, "avisos");

    muda("characters", "aya", { name: "Aya", level: 61 });
    muda("characters", "aya", { name: "Aya", level: 62 });
    muda("missoes", "m1", { titulo: "Caçada" });
    await vi.advanceTimersByTimeAsync(60_000);

    expect(enviados.map(([canal]) => canal).sort()).toEqual(["avisos", "ficha"]);
    expect(enviados.find(([c]) => c === "ficha")![1]).toContain("subiu para o nível 62");
    expect(enviados.find(([c]) => c === "avisos")![1]).toContain("Caçada");
  });
});
