import type { APIEmbed } from "discord.js";
import { describe, expect, it, vi } from "vitest";
import { normalizeCharacter } from "../../characters/kit/lib/normalizeCharacter.js";
import { preccis, status } from "../../characters/embeds/__tests__/fixtures.js";
import { embedSize } from "../../characters/embeds/pack.js";
import { createAjudaCommand } from "../ajuda.js";
import { createCenarioCommand } from "../cenario.js";
import { createCharacterCommands } from "../personagem.js";
import { createRegistry, type Command, type MessageLike, type ReplyOptions } from "../registry.js";

const aya = normalizeCharacter({ id: "a1", name: "Aya", raca: "Elfa", classe: "Maga", level: 3, retrato: "data:image/webp;base64,xx" });
const akira = normalizeCharacter({ id: "a2", name: "Akira" });
const PNG = Buffer.from("png");

function fakeMessage(content: string) {
  const replies: ReplyOptions[] = [];
  const sent: ReplyOptions[] = [];
  const msg: MessageLike = {
    author: { id: "u1", bot: false },
    content,
    channelId: "ch1",
    channel: {
      sendTyping: vi.fn(async () => undefined),
      send: vi.fn(async (o: ReplyOptions) => {
        sent.push(o);
        return undefined;
      }),
    },
    reply: vi.fn(async (o: ReplyOptions) => {
      replies.push(o);
      return undefined;
    }),
  };
  return { msg, replies, sent };
}

function setup(over: Partial<Parameters<typeof createCharacterCommands>[0]> = {}) {
  const deps = {
    list: vi.fn(async () => [preccis, aya, akira]),
    loadStatus: vi.fn(async () => status),
    portrait: vi.fn(async (r: string | undefined) => (r ? PNG : undefined)),
    ...over,
  };
  const commands: Command[] = createCharacterCommands(deps);
  const registry = createRegistry(commands, { cooldownMs: 0 });
  const run = async (text: string) => {
    const m = fakeMessage(text);
    await registry.handle(m.msg);
    return m;
  };
  return { deps, run };
}

const titles = (embeds?: APIEmbed[]) => (embeds ?? []).map((e) => e.title);

describe("comandos de personagem", () => {
  it("sem nome explica o uso de cada comando, sem ler o Grimório", async () => {
    const { run, deps } = setup();
    expect((await run("!personagem")).replies[0].content).toBe("Use `!personagem NomeDoPersonagem`.");
    expect((await run("!status")).replies[0].content).toBe("Use `!status NomeDoPersonagem`.");
    expect((await run("!inventario")).replies[0].content).toBe("Use `!inventario NomeDoPersonagem`.");
    expect((await run("!magias")).replies[0].content).toBe("Use `!magias NomeDoPersonagem`.");
    expect((await run("!meusbuffs")).replies[0].content).toBe("Use `!meusbuffs NomeDoPersonagem`.");
    expect(deps.list).not.toHaveBeenCalled();
  });

  it("!personagem responde com o cartão e o retrato anexado como miniatura", async () => {
    const { run } = setup();
    const { msg, replies } = await run("!personagem AYA");
    expect(msg.channel.sendTyping).toHaveBeenCalled();
    expect(titles(replies[0].embeds)).toEqual(["📜 Aya"]);
    expect(replies[0].embeds?.[0].thumbnail).toEqual({ url: "attachment://retrato.png" });
    expect(replies[0].files).toEqual([{ attachment: PNG, name: "retrato.png" }]);
  });

  it("sem retrato não anexa nada", async () => {
    const { run } = setup();
    const { replies } = await run("!personagem preccis");
    expect(replies[0].embeds?.[0].thumbnail).toBeUndefined();
    expect(replies[0].files).toBeUndefined();
  });

  it("cada comando monta o seu cartão", async () => {
    const { run, deps } = setup();
    expect(titles((await run("!status preccis")).replies[0].embeds)).toEqual(["📊 Status — Preccis"]);
    expect(deps.loadStatus).toHaveBeenCalledWith("p1");
    expect(titles((await run("!inventario preccis")).replies[0].embeds)).toEqual(["🎒 Inventário — Preccis"]);
    expect(titles((await run("!inventário preccis")).replies[0].embeds)).toEqual(["🎒 Inventário — Preccis"]);
    expect(titles((await run("!magias preccis")).replies[0].embeds)).toEqual(["📖 Magias — Preccis (3)"]);
    expect(titles((await run("!meusbuffs preccis")).replies[0].embeds)).toEqual(["✨ Buffs — Preccis"]);
    expect(titles((await run("!buffsde aya")).replies[0].embeds)).toEqual(["✨ Buffs — Aya"]);
    expect(titles((await run("!personagens")).replies[0].embeds)).toEqual(["📜 Personagens do Grimório (3)"]);
  });

  it("status ainda não salvo", async () => {
    const { run } = setup({ loadStatus: vi.fn(async () => null) });
    const { replies } = await run("!status preccis");
    expect(JSON.stringify(replies[0].embeds)).toContain("Preccis ainda não tem status salvos no Grimório.");
  });

  it("ambíguo e não encontrado falam de personagens", async () => {
    const { run } = setup();
    expect((await run("!magias a")).replies[0].content).toBe("Encontrei vários personagens: • Akira • Aya — digite o nome completo.");
    expect((await run("!status zzz")).replies[0].content).toBe("Não encontrei nenhum personagem com “zzz”.");
  });

  it("erro de leitura (lista ou status) responde com mensagem amigável", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const READ_ERROR = "Não consegui ler o Grimório agora. Tente de novo em instantes.";
    const broken = setup({ list: vi.fn(async () => Promise.reject(new Error("offline"))) });
    expect((await broken.run("!personagem aya")).replies[0].content).toBe(READ_ERROR);
    expect((await broken.run("!personagens")).replies[0].content).toBe(READ_ERROR);
    const noStatus = setup({ loadStatus: vi.fn(async () => Promise.reject(new Error("offline"))) });
    expect((await noStatus.run("!status aya")).replies[0].content).toBe(READ_ERROR);
    spy.mockRestore();
  });

  it("mais de 10 cartões seguem em mensagens no mesmo canal", async () => {
    const habilidades = Array.from({ length: 400 }, (_, i) => `Habilidade ${i} ${"x".repeat(170)}`);
    const big = normalizeCharacter({ id: "b", name: "Bigorna", habilidades, retrato: "data:image/png;base64,xx" });
    const { run } = setup({ list: vi.fn(async () => [big]) });
    const { replies, sent } = await run("!personagem bigorna");
    expect(replies[0].files).toHaveLength(1);
    expect(sent.length).toBeGreaterThan(0);
    expect(sent.every((s) => s.files === undefined)).toBe(true);
    // O Discord soma os cartões da mesma mensagem: até 10 cartões e 6000 caracteres no total.
    for (const m of [replies[0], ...sent]) {
      expect(m.embeds?.length ?? 0).toBeLessThanOrEqual(10);
      expect((m.embeds ?? []).reduce((n, e) => n + embedSize(e), 0)).toBeLessThanOrEqual(6000);
    }
    const all = [...(replies[0].embeds ?? []), ...sent.flatMap((s) => s.embeds ?? [])];
    expect(all.flatMap((e) => e.fields ?? []).filter((f) => f.name.startsWith("✨ Habilidades")).map((f) => f.value).join("\n").split("\n")).toHaveLength(400);
  });
});

describe("!ajuda", () => {
  it("lista todos os comandos na ordem do registro, com uso, descrição e exemplo", async () => {
    const commands: Command[] = [
      ...createCharacterCommands({ list: vi.fn(), loadStatus: vi.fn(), portrait: vi.fn() }),
      createCenarioCommand({ list: vi.fn(), load: vi.fn(), render: vi.fn() }),
    ];
    commands.push(createAjudaCommand(commands));
    const registry = createRegistry(commands, { cooldownMs: 0 });
    for (const text of ["!ajuda", "!comandos", "!HELP"]) {
      const { msg, replies } = fakeMessage(text);
      await registry.handle(msg);
      const [card] = replies[0].embeds ?? [];
      expect(card.title).toBe("📖 Comandos do Grimório");
      expect(card.fields?.map((f) => f.name)).toEqual([
        "!personagens", "!personagem <nome>", "!status <nome>", "!inventario <nome>", "!magias <nome>", "!meusbuffs <nome>", "!cenario <nome>", "!ajuda",
      ]);
      expect(card.fields?.[1].value).toBe("Ficha completa: recursos, perfil, habilidades e mais.\nEx.: `!personagem preccis`");
    }
  });
});
