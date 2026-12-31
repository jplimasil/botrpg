import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MessageLike } from "../../commands/registry.js";
import { memoryLinkStore } from "../../links/store.js";

const faces = vi.hoisted(() => ({ fila: [] as number[] }));
vi.mock("../kit/lib/rollem/random.js", () => ({ randomInt: () => (faces.fila.shift() ?? 1) - 1 }));

import { createDadosDoDiscord } from "../discord.js";

const CANAL = "652";
const msg = (content: string, over: Partial<MessageLike> = {}) => {
  const reply = vi.fn(async () => {});
  const m: MessageLike = {
    author: { id: "10", bot: false, username: "ana", displayName: "Ana" },
    member: { displayName: "Ana da Mesa" },
    content,
    channelId: CANAL,
    channel: { sendTyping: async () => {}, send: async () => {} },
    reply,
    ...over,
  };
  return { m, reply };
};

function setup(over: { nome?: () => Promise<string | null>; gravar?: () => Promise<void> } = {}) {
  const gravar = vi.fn(over.gravar ?? (async () => {}));
  const nome = vi.fn(over.nome ?? (async () => "Akira"));
  const links = memoryLinkStore({ "10": { characterId: "akira", name: "Akira antigo", linkedAt: "x" } });
  return { gravar, nome, ouvir: createDadosDoDiscord({ channelId: CANAL, links, nome, gravar }) };
}

beforeEach(() => {
  faces.fila = [];
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("rolar digitando no Discord", () => {
  it("d20 e 1d20 rolam, com o personagem do !eu sou, respondem e vão para o site", async () => {
    for (const texto of ["d20", "1d20"]) {
      faces.fila = [14];
      const { ouvir, gravar } = setup();
      const { m, reply } = msg(texto);
      await ouvir(m);
      expect(reply).toHaveBeenCalledWith({ content: "🎲 **Akira** (Ana da Mesa)\n### Total: 14\n-# 1d20 (14)", allowedMentions: { parse: [], repliedUser: false } });
      expect(gravar).toHaveBeenCalledWith({
        uid: "discord:10",
        autor: "Ana da Mesa",
        personagemId: "akira",
        personagem: "Akira",
        expressao: texto,
        resultado: "` 14 ` ⟵ [14] 1d20",
      });
    }
  });

  it("a sintaxe toda do Rollem, com rótulo e repetição", async () => {
    faces.fila = [6, 2, 3];
    const { ouvir, gravar } = setup();
    const { m, reply } = msg("3#d6+1 dano");
    await ouvir(m);
    expect(gravar).toHaveBeenCalledWith(expect.objectContaining({ expressao: "3#d6+1 dano" }));
    expect(reply).toHaveBeenCalledWith(expect.objectContaining({ content: expect.stringContaining("🎲 **Akira** (Ana da Mesa)\ndano: **7** ⟵ 1d6 (**6**) + 1\n") }));
  });

  it("sem !eu sou, ou com a ficha apagada, rola com o nome da pessoa", async () => {
    const sem = setup();
    const a = msg("d6", { author: { id: "99", bot: false, displayName: "Bia" }, member: null });
    await sem.ouvir(a.m);
    expect(sem.gravar).toHaveBeenCalledWith(expect.objectContaining({ uid: "discord:99", autor: "Bia", personagemId: null, personagem: null }));
    const apagada = setup({ nome: async () => null });
    await apagada.ouvir(msg("d6").m);
    expect(apagada.gravar).toHaveBeenCalledWith(expect.objectContaining({ personagemId: null, personagem: null }));
  });

  it("se o Grimório não responder o nome, usa o do vínculo", async () => {
    const { ouvir, gravar } = setup({ nome: async () => Promise.reject(new Error("offline")) });
    await ouvir(msg("d6").m);
    expect(gravar).toHaveBeenCalledWith(expect.objectContaining({ personagemId: "akira", personagem: "Akira antigo" }));
  });

  it("conversa, comandos, outros canais e outros bots não rolam", async () => {
    const { ouvir, gravar } = setup();
    const casos = [msg("bora jogar às 20?"), msg("!dano 2d6"), msg("d20", { channelId: "1" }), msg("d20", { author: { id: "1", bot: true } }), msg(""), msg("5+3")];
    for (const { m, reply } of casos) {
      await ouvir(m);
      expect(reply).not.toHaveBeenCalled();
    }
    expect(gravar).not.toHaveBeenCalled();
  });

  it("rolagem que o motor recusa explica o motivo", async () => {
    const { ouvir, gravar } = setup();
    const { m, reply } = msg("1000d6");
    await ouvir(m);
    expect(reply).toHaveBeenCalledWith(expect.objectContaining({ content: "O máximo é de 100 dados por rolagem." }));
    expect(gravar).not.toHaveBeenCalled();
  });

  it("resultado enorme é cortado no Discord e vai inteiro para o site", async () => {
    const { ouvir, gravar } = setup();
    const { m, reply } = msg("60#8d6");
    await ouvir(m);
    const { content } = (reply.mock.calls[0] as unknown as [{ content: string }])[0];
    expect(content.length).toBeLessThanOrEqual(2000);
    expect(content).toMatch(/aba Dados do site/);
    expect((gravar.mock.calls[0] as unknown as [{ resultado: string }])[0].resultado.split("\n")).toHaveLength(60);
  });

  it("se não salvar no site, avisa; o resultado do Discord continua valendo", async () => {
    const { ouvir } = setup({ gravar: async () => Promise.reject(new Error("x")) });
    const { m, reply } = msg("d6");
    await ouvir(m);
    expect(reply).toHaveBeenCalledTimes(2);
    expect(reply).toHaveBeenLastCalledWith(expect.objectContaining({ content: expect.stringContaining("não chegou ao site") }));
  });
});
