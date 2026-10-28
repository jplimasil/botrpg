import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { status } from "../../characters/embeds/__tests__/fixtures.js";
import { normalizeCharacter } from "../../characters/kit/lib/normalizeCharacter.js";
import { fileLinkStore, memoryLinkStore, type LinkStore } from "../../links/store.js";
import { createAjudaCommand } from "../ajuda.js";
import { createEuCommand } from "../eu.js";
import { createHpCommands } from "../hp.js";
import { createCharacterCommands } from "../personagem.js";
import { createRegistry, type Command, type MessageLike, type ReplyOptions } from "../registry.js";

const vagro = normalizeCharacter({ id: "v1", name: "Vagro", hp: { current: 1200, max: 2000 } });
const aya = normalizeCharacter({ id: "a1", name: "Aya", hp: { current: 100, max: 100 } });

function setup(links: LinkStore = memoryLinkStore(), list = [vagro, aya]) {
  const deps = {
    list: vi.fn(async () => list),
    loadStatus: vi.fn(async () => status),
    portrait: vi.fn(async () => undefined),
    applyHp: vi.fn(async (_id: string, delta: number) => ({ before: 1200, after: 1200 + delta, max: 2000 })),
    random: () => 0.5,
    links,
    now: () => new Date("2026-10-27T12:00:00Z"),
  };
  const commands: Command[] = [createEuCommand(deps), ...createCharacterCommands(deps), ...createHpCommands(deps)];
  commands.push(createAjudaCommand(commands));
  const registry = createRegistry(commands, { cooldownMs: 0 });
  const run = async (content: string, userId = "u1") => {
    const replies: ReplyOptions[] = [];
    const msg: MessageLike = {
      author: { id: userId, bot: false, username: `user_${userId}` },
      content,
      channelId: "ch1",
      channel: { sendTyping: vi.fn(async () => undefined), send: vi.fn(async () => undefined) },
      reply: vi.fn(async (o: ReplyOptions) => void replies.push(o)),
    };
    await registry.handle(msg);
    return replies;
  };
  const text = async (content: string, userId?: string) => (await run(content, userId))[0].content;
  return { deps, run, text, links };
}

describe("!eu", () => {
  it("liga a conta ao personagem e mostra quem você é", async () => {
    const { text, links } = setup();
    expect(await text("!eu")).toMatch(/^Você ainda não tem personagem\./);
    expect(await text("!eu sou VAGR")).toMatch(/^✅ Pronto, agora você é \*\*Vagro\*\*\./);
    expect(await links.get("u1")).toEqual({ characterId: "v1", name: "Vagro", user: "user_u1", linkedAt: "2026-10-27T12:00:00.000Z" });
    expect(await text("!eu")).toBe("Você é **Vagro**.");
    // Cada conta tem o seu.
    expect(await text("!eu", "u2")).toMatch(/^Você ainda não tem personagem\./);
  });

  it("trocar de personagem e desfazer", async () => {
    const { text } = setup();
    await text("!eu sou vagro");
    await text("!eu sou aya");
    expect(await text("!eu")).toBe("Você é **Aya**.");
    expect(await text("!eu esquecer")).toBe("Pronto, sua conta não está mais ligada a nenhum personagem.");
    expect(await text("!eu esquecer")).toBe("Sua conta não estava ligada a nenhum personagem.");
    expect(await text("!eu")).toMatch(/^Você ainda não tem personagem\./);
  });

  it("nome desconhecido, sem nome e outras palavras", async () => {
    const { text, links } = setup();
    expect(await text("!eu sou dragão")).toMatch(/^Não encontrei nenhum personagem/);
    expect(await text("!eu sou")).toBe("Use `!eu sou NomeDoPersonagem`.");
    expect(await text("!eu quero vagro")).toMatch(/^Use `!eu sou NomeDoPersonagem` para ligar/);
    expect(await links.get("u1")).toBeUndefined();
  });

  it("personagem apagado do Grimório", async () => {
    const { text } = setup(memoryLinkStore({ u1: { characterId: "x9", linkedAt: "" } }));
    expect(await text("!eu")).toBe("O seu personagem não está mais no Grimório. Use `!eu sou NomeDoPersonagem` de novo.");
    expect(await text("!status")).toBe("O seu personagem não está mais no Grimório. Use `!eu sou NomeDoPersonagem` de novo.");
  });

  it("falha ao gravar avisa sem fingir que deu certo", async () => {
    const broken: LinkStore = { ...memoryLinkStore(), set: async () => Promise.reject(new Error("disco cheio")) };
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { text } = setup(broken);
    expect(await text("!eu sou vagro")).toBe("Não consegui guardar agora. Tente de novo em instantes.");
  });
});

describe("comandos sem o nome", () => {
  it("usam o personagem da conta", async () => {
    const { run, text } = setup();
    expect(await text("!status")).toBe(
      "Use `!status NomeDoPersonagem` ou diga quem você é com `!eu sou NomeDoPersonagem` e use sem o nome.",
    );
    await text("!eu sou vagro");
    expect((await run("!status"))[0].embeds?.[0].title).toBe("📊 Status — Vagro");
    expect((await run("!personagem"))[0].embeds?.[0].title).toBe("📜 Vagro");
    expect((await run("!meusbuffs"))[0].embeds?.[0].title).toBe("✨ Buffs — Vagro");
    // Com nome, continua valendo o nome digitado.
    expect((await run("!status aya"))[0].embeds?.[0].title).toBe("📊 Status — Aya");
  });

  it("!dano e !cura só com o valor", async () => {
    const { deps, text } = setup();
    expect(await text("!dano 12")).toBe(
      "Use `!dano NomeDoPersonagem 12` ou diga quem você é com `!eu sou NomeDoPersonagem` e use sem o nome.",
    );
    expect(deps.applyHp).not.toHaveBeenCalled();
    await text("!eu sou vagro");
    await text("!dano 2d6 + 3");
    expect(deps.applyHp).toHaveBeenLastCalledWith("v1", -11);
    await text("!cura 15");
    expect(deps.applyHp).toHaveBeenLastCalledWith("v1", 15);
    // Nome e valor continuam funcionando para atingir outro personagem.
    await text("!dano aya 5");
    expect(deps.applyHp).toHaveBeenLastCalledWith("a1", -5);
    // Só o nome, sem valor, continua sendo erro de uso.
    expect(await text("!dano aya")).toMatch(/^Use `!dano NomeDoPersonagem 12`/);
  });

  it("o !ajuda mostra o nome como opcional", async () => {
    const { run } = setup();
    const names = (await run("!ajuda"))[0].embeds?.flatMap((e) => e.fields ?? []).map((f) => f.name);
    expect(names).toEqual(expect.arrayContaining(["!eu sou <nome>", "!status [nome]", "!dano [nome] <valor>"]));
  });
});

describe("fileLinkStore", () => {
  let dir: string | undefined;
  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it("guarda no arquivo e lê de volta depois de reiniciar", async () => {
    dir = await mkdtemp(join(tmpdir(), "vinculos-"));
    const path = join(dir, "sub", "vinculos.json");
    const a = fileLinkStore(path);
    expect(await a.get("u1")).toBeUndefined();
    await Promise.all([a.set("u1", { characterId: "v1", linkedAt: "t" }), a.set("u2", { characterId: "a1", linkedAt: "t" })]);
    expect(JSON.parse(await readFile(path, "utf8"))).toEqual({
      u1: { characterId: "v1", linkedAt: "t" },
      u2: { characterId: "a1", linkedAt: "t" },
    });
    const b = fileLinkStore(path);
    expect(await b.get("u2")).toEqual({ characterId: "a1", linkedAt: "t" });
    expect(await b.remove("u2")).toBe(true);
    expect(await b.remove("u2")).toBe(false);
    expect(await fileLinkStore(path).get("u2")).toBeUndefined();
  });

  it("arquivo corrompido vira erro, sem apagar o que existe", async () => {
    dir = await mkdtemp(join(tmpdir(), "vinculos-"));
    const path = join(dir, "vinculos.json");
    await writeFile(path, "{ quebrado", "utf8");
    const s = fileLinkStore(path);
    await expect(s.get("u1")).rejects.toThrow();
    await expect(s.set("u1", { characterId: "v1", linkedAt: "t" })).rejects.toThrow();
    expect(await readFile(path, "utf8")).toBe("{ quebrado");
  });
});
