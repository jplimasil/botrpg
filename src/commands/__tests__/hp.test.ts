import { describe, expect, it, vi } from "vitest";
import { normalizeCharacter } from "../../characters/kit/lib/normalizeCharacter.js";
import { createAjudaCommand } from "../ajuda.js";
import { createHpCommands, createResourceCommands } from "../hp.js";
import { memoryLinkStore } from "../../links/store.js";
import { createRegistry, type Command, type MessageLike, type ReplyOptions } from "../registry.js";

const vagro = normalizeCharacter({ id: "v1", name: "Vagro", hp: { current: 1200, max: 2000 }, retrato: "data:image/png;base64,xx" });
const aya = normalizeCharacter({ id: "a1", name: "Aya", hp: { current: 100, max: 100 } });
const akira = normalizeCharacter({ id: "a2", name: "Akira", hp: { current: 5, max: 50 } });
const PNG = Buffer.from("png");

function fakeMessage(content: string) {
  const replies: ReplyOptions[] = [];
  const msg: MessageLike = {
    author: { id: "u1", bot: false, username: "jota_user", displayName: "Jota" },
    member: { displayName: "Mestre Jota" },
    content,
    channelId: "ch1",
    channel: { sendTyping: vi.fn(async () => undefined), send: vi.fn(async () => undefined) },
    reply: vi.fn(async (o: ReplyOptions) => {
      replies.push(o);
      return undefined;
    }),
  };
  return { msg, replies };
}

function setup(over: Partial<Parameters<typeof createHpCommands>[0]> = {}) {
  const deps = {
    list: vi.fn(async () => [vagro, aya, akira]),
    applyHp: vi.fn(async (_id: string, delta: number) => ({ before: 1200, after: Math.max(0, 1200 + delta), max: 2000 })),
    applyResource: vi.fn(async (_id: string, _key: string, delta: number) => ({ before: 30, after: Math.max(0, 30 + delta), max: 40 })),
    portrait: vi.fn(async (r: string | undefined) => (r ? PNG : undefined)),
    random: () => 0.5,
    ...over,
  };
  const commands: Command[] = createHpCommands(deps);
  commands.push(...createResourceCommands(deps));
  commands.push(createAjudaCommand(commands));
  const registry = createRegistry(commands); // espera padrão de 3 s: !dano e !cura precisam ignorá-la
  const run = async (text: string) => {
    const m = fakeMessage(text);
    await registry.handle(m.msg);
    return m;
  };
  return { deps, run };
}

const USO_DANO = "Use `!dano NomeDoPersonagem 12` ou `!dano NomeDoPersonagem 2d6+3`.";

describe("!dano e !cura", () => {
  it("aplica dano com dados e responde com o cartão, retrato e autor", async () => {
    const { run, deps } = setup();
    const { msg, replies } = await run("!dano vagro 2d6 + 3");
    expect(msg.channel.sendTyping).toHaveBeenCalled();
    expect(deps.applyHp).toHaveBeenCalledWith("v1", -11);
    const [card] = replies[0].embeds ?? [];
    expect(card.title).toBe("💥 Vagro sofreu 11 de dano");
    expect(card.description).toContain("🎲 2d6+3: [4, 4] + 3 = **11**");
    expect(card.footer?.text).toBe("Aplicado por Mestre Jota · Grimório Arcano");
    expect(card.thumbnail).toEqual({ url: "attachment://retrato.png" });
    expect(replies[0].files).toEqual([{ attachment: PNG, name: "retrato.png" }]);
  });

  it("cura soma à vida", async () => {
    const { run, deps } = setup();
    await run("!cura akira 15");
    expect(deps.applyHp).toHaveBeenCalledWith("a2", 15);
  });

  it("cura em quem já está com a vida cheia não grava nada", async () => {
    const { run, deps } = setup();
    const { replies } = await run("!cura aya 10");
    expect(replies[0].content).toBe("Aya já está com a vida cheia.");
    expect(deps.applyHp).not.toHaveBeenCalled();
  });

  it("uso, valor inválido, zero e grande demais", async () => {
    const { run, deps } = setup();
    expect((await run("!dano")).replies[0].content).toBe(USO_DANO);
    expect((await run("!dano vagro")).replies[0].content).toBe(USO_DANO);
    expect((await run("!dano vagro muito")).replies[0].content).toBe(USO_DANO);
    expect((await run("!cura vagro")).replies[0].content).toBe("Use `!cura NomeDoPersonagem 12` ou `!cura NomeDoPersonagem 2d6+3`.");
    expect((await run("!dano vagro 1d4-10")).replies[0].content).toBe("O valor precisa ser maior que zero (deu -7).");
    expect((await run("!dano vagro 999d6")).replies[0].content).toBe(
      "Valor grande demais: até 100 dados, 1.000.000 faces e 1.000.000.000 por número.",
    );
    expect(deps.applyHp).not.toHaveBeenCalled();
    expect(deps.list).not.toHaveBeenCalled();
  });

  it("ambíguo e não encontrado", async () => {
    const { run } = setup();
    expect((await run("!dano a 5")).replies[0].content).toBe("Encontrei vários personagens: • Akira • Aya — digite o nome completo.");
    expect((await run("!cura zzz 5")).replies[0].content).toBe("Não encontrei nenhum personagem com “zzz”.");
  });

  it("falha ao ler ou gravar avisa que nada mudou", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const saveFails = setup({ applyHp: vi.fn(async () => Promise.reject(new Error("offline"))) });
    expect((await saveFails.run("!dano vagro 5")).replies[0].content).toBe("Não consegui salvar no Grimório agora. Nada foi alterado.");
    const readFails = setup({ list: vi.fn(async () => Promise.reject(new Error("offline"))) });
    expect((await readFails.run("!dano vagro 5")).replies[0].content).toBe("Não consegui ler o Grimório agora. Tente de novo em instantes.");
    spy.mockRestore();
  });

  it("golpes seguidos no mesmo canal não são ignorados", async () => {
    const { run, deps } = setup();
    await run("!dano vagro 5");
    await run("!dano akira 7");
    await run("!cura vagro 1");
    expect(deps.applyHp).toHaveBeenCalledTimes(3);
  });

  it("aparecem no !ajuda", async () => {
    const { run } = setup();
    const [card] = (await run("!ajuda")).replies[0].embeds ?? [];
    expect(card.fields?.map((f) => f.name)).toEqual([
      "!dano <nome> <valor>", "!cura <nome> <valor>",
      "!mana <+ ou -valor> <nome>", "!energia <+ ou -valor> <nome>", "!ajuda"]);
    expect(card.fields?.[0].value).toBe("Aplica dano na vida de um personagem (número ou dados).\nEx.: `!dano vagro 2d6+3`");
  });
});

describe("mana e energia", () => {
  const maga = normalizeCharacter({ id: "m1", name: "Maga", mp: { current: 30, max: 40 }, energia: { current: 0, max: 10 } });
  const comMaga = () => setup({ list: vi.fn(async () => [maga]) });

  it("!gastarmana tira da mana, com dados, e mostra o cartão", async () => {
    const { run, deps } = comMaga();
    const [card] = (await run("!gastarmana maga 2d6")).replies[0].embeds ?? [];
    expect(deps.applyResource).toHaveBeenCalledWith("m1", "mp", -8);
    expect(card.title).toBe("💧 Maga gastou 8 de mana");
    expect(card.description).toContain("22/40 (era 30)");
    expect(deps.applyHp).not.toHaveBeenCalled();
  });

  it("!reduzirmana e !reduzirenergia são outros nomes para gastar", async () => {
    const { run, deps } = comMaga();
    await run("!reduzirmana maga 5");
    expect(deps.applyResource).toHaveBeenCalledWith("m1", "mp", -5);
  });

  it("recuperar soma", async () => {
    const { run, deps } = comMaga();
    await run("!recuperarmana maga 5");
    await run("!recuperarenergia maga 3");
    expect(deps.applyResource.mock.calls).toEqual([["m1", "mp", 5], ["m1", "energia", 3]]);
  });

  it("quem já está zerado ou cheio não grava nada", async () => {
    const { run, deps } = comMaga();
    expect((await run("!gastarenergia maga 3")).replies[0].content).toBe("Maga já está sem energia.");
    const cheia = setup({ list: vi.fn(async () => [{ ...maga, mp: { current: 40, max: 40 } }]) });
    expect((await cheia.run("!recuperarmana maga 3")).replies[0].content).toBe("Maga já está com a mana cheia.");
    expect(deps.applyResource).not.toHaveBeenCalled();
    expect(cheia.deps.applyResource).not.toHaveBeenCalled();
  });

  it.each([
    ["!mana -10 maga", "mp", -10],
    ["!mana +10 maga", "mp", 10],
    ["!mana 10 maga", "mp", 10],
    ["!mana maga -10", "mp", -10],
    ["!mana maga 10", "mp", 10],
    ["!mana - 10 maga", "mp", -10],
    ["!mana -2d6+3 maga", "mp", -11],
    ["!mana -2d6 + 3 maga", "mp", -11],
    ["!energia +5 maga", "energia", 5],
  ])("%s", async (texto, recurso, delta) => {
    const { run, deps } = comMaga();
    await run(texto);
    expect(deps.applyResource.mock.calls).toEqual([["m1", recurso, delta]]);
  });

  it("nome com espaço e número", async () => {
    const clone = normalizeCharacter({ id: "c2", name: "Clone 2", mp: { current: 30, max: 40 } });
    const { run, deps } = setup({ list: vi.fn(async () => [clone]) });
    await run("!mana -10 clone 2");
    await run("!mana clone 2 -10");
    expect(deps.applyResource.mock.calls).toEqual([["c2", "mp", -10], ["c2", "mp", -10]]);
  });

  it("só o valor vale para o personagem do !eu sou", async () => {
    const links = memoryLinkStore({ u1: { characterId: "m1", linkedAt: "" } });
    const { run, deps } = setup({ list: vi.fn(async () => [maga]), links });
    await run("!mana -10");
    expect(deps.applyResource).toHaveBeenCalledWith("m1", "mp", -10);
  });

  it("sem !eu sou, só o valor ensina a forma curta", async () => {
    const { run } = setup({ list: vi.fn(async () => [maga]), links: memoryLinkStore() });
    expect((await run("!mana -10")).replies[0].content).toContain("Use `!mana -10 NomeDoPersonagem` ou diga quem você é");
    expect((await run("!energia 10")).replies[0].content).toContain("Use `!energia +10 NomeDoPersonagem` ou diga quem você é");
  });

  it("sem valor explica o uso", async () => {
    const { run, deps } = comMaga();
    const uso = "Use `!mana -10 NomeDoPersonagem` para tirar ou `!mana +10 NomeDoPersonagem` para devolver.";
    expect((await run("!mana")).replies[0].content).toBe(uso);
    expect((await run("!mana maga")).replies[0].content).toBe(uso);
    expect((await run("!mana -10")).replies[0].content).toBe(uso);
    expect(deps.applyResource).not.toHaveBeenCalled();
  });
});
