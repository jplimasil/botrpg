import type { APIEmbed } from "discord.js";
import { describe, expect, it, vi } from "vitest";
import { STATUS_BUFFS } from "../../buffs/data.js";
import { chunkMessages, embedSize } from "../../characters/embeds/pack.js";
import { buffsCards, buffsListCards, characterBuffs, characterBuffsCards } from "../../buffs/cards.js";
import { normalizeCharacter } from "../../characters/kit/lib/normalizeCharacter.js";
import type { CharacterStatus } from "../../characters/kit/types/character.js";
import { createBuffsCommand, findStatus } from "../buffs.js";
import { createRegistry, type MessageLike, type ReplyOptions } from "../registry.js";

async function run(content: string) {
  const replies: ReplyOptions[] = [];
  const sent: ReplyOptions[] = [];
  const msg: MessageLike = {
    author: { id: "u1", bot: false },
    content,
    channelId: "ch1",
    channel: { sendTyping: vi.fn(async () => undefined), send: vi.fn(async (o: ReplyOptions) => void sent.push(o)) },
    reply: vi.fn(async (o: ReplyOptions) => void replies.push(o)),
  };
  await createRegistry([createBuffsCommand()], { cooldownMs: 0 }).handle(msg);
  return { replies, sent };
}

/** Limites do Discord para um cartão. */
function expectWithinLimits(e: APIEmbed) {
  expect(embedSize(e)).toBeLessThanOrEqual(6000);
  expect(e.title!.length).toBeLessThanOrEqual(256);
  expect(e.description?.length ?? 0).toBeLessThanOrEqual(4096);
  expect(e.fields?.length ?? 0).toBeLessThanOrEqual(25);
  for (const f of e.fields ?? []) {
    expect(f.name.length).toBeLessThanOrEqual(256);
    expect(f.value.length).toBeLessThanOrEqual(1024);
    expect(f.value.length).toBeGreaterThan(0);
  }
}

describe("findStatus", () => {
  it("ignora acentos e maiúsculas e prefere o nome exato", () => {
    expect(findStatus("FORCA")).toMatchObject({ kind: "found", item: { name: "Força" } });
    expect(findStatus("forca de vontade")).toMatchObject({ kind: "found", item: { name: "Força de Vontade" } });
    expect(findStatus("tecnica")).toMatchObject({ kind: "found", item: { name: "Técnica" } });
    expect(findStatus("tecnica com m")).toMatchObject({ kind: "found", item: { name: "Técnica com magia" } });
  });

  it("aceita o nome usado na ficha do Grimório (Constituição)", () => {
    expect(findStatus("constituição")).toMatchObject({ kind: "found", item: { name: "Constituição Física" } });
  });

  it("vários status parecidos viram uma lista, sem repetir o mesmo status", () => {
    const r = findStatus("constitu");
    expect(r.kind).toBe("reply");
    if (r.kind === "reply") {
      expect(r.content).toContain("Constituição Física");
      expect(r.content).toContain("Constituição Mágica");
      expect(r.content.match(/Constituição Física/g)).toHaveLength(1);
    }
  });

  it("nome desconhecido sugere a lista", () => {
    const r = findStatus("dragão");
    expect(r).toMatchObject({ kind: "reply" });
    if (r.kind === "reply") expect(r.content).toContain("`!buffs`");
  });
});

describe("cartões de buffs", () => {
  it("um campo por nível, com nome e tipo do ganho", () => {
    const [card] = buffsCards(STATUS_BUFFS.find((s) => s.name === "Força")!);
    expect(card.title).toBe("✨ Buffs — Força");
    expect(card.fields?.map((f) => f.name)).toEqual([
      "Nível 10 · Aumento Gradativo (Habilidade)",
      "Nível 25 · Tremor de Músculos (Vantagem)",
      "Nível 40 · Salto de poder (Habilidade)",
      "Nível 50 · Músculos Divinos (Passiva)",
    ]);
    expect(card.fields?.[0].value).toBe("• A cada 10 de força seu dano total aumenta em +1d100.");
  });

  it("todos os status cabem nos limites do Discord", () => {
    for (const s of STATUS_BUFFS) buffsCards(s).forEach(expectWithinLimits);
    buffsListCards().forEach(expectWithinLimits);
  });

  it("status gigantes continuam em outros cartões em vez de serem cortados", () => {
    const huge = { name: "Teste", group: "Requisitos" as const, levels: Array.from({ length: 40 }, (_, i) => ({ level: i + 1, lines: ["x".repeat(900)] })) };
    const cards = buffsCards(huge);
    expect(cards.length).toBeGreaterThan(1);
    cards.forEach(expectWithinLimits);
    expect(cards.flatMap((c) => c.fields ?? [])).toHaveLength(40);
  });

  it("a lista mostra todos os status com seus níveis", () => {
    const text = buffsListCards().flatMap((c) => c.fields ?? []).map((f) => f.value).join("\n");
    for (const s of STATUS_BUFFS) expect(text).toContain(`**${s.name}**`);
    expect(text).toContain("**Força** · níveis 10, 25, 40, 50");
  });
});

describe("!buffs", () => {
  it("sem nome responde com a lista", async () => {
    const { replies } = await run("!buffs");
    expect(replies[0].embeds?.[0].title).toBe("✨ Buffs dos Status");
  });

  it("com nome responde com os ganhos do status (também como !buff)", async () => {
    expect((await run("!buffs velocidade")).replies[0].embeds?.[0].title).toBe("✨ Buffs — Velocidade");
    expect((await run("!BUFF percepcao")).replies[0].embeds?.[0].title).toBe("✨ Buffs — Percepção");
  });

  it("nome desconhecido responde em texto", async () => {
    const { replies } = await run("!buffs xyz");
    expect(replies[0].content).toMatch(/^Não encontrei nenhum status/);
  });
});

describe("buffs de um personagem", () => {
  const vagro = normalizeCharacter({ id: "v1", name: "Vagro" });
  const attr = (id: number, name: string, value: number) => ({ id, name, value, description: "" });
  const status: CharacterStatus = {
    requisitos: [attr(1, "Força", 28), attr(2, "Agilidade", 40), attr(3, "Constituição", 50), attr(4, "Coragem", 5), attr(5, "Constituição Mágica", 40)],
    rolagem: [attr(1, "Intuição", 10)],
  };

  it("libera os níveis alcançados e aponta o próximo marco", () => {
    const byName = Object.fromEntries(characterBuffs(status).map((b) => [b.status.name, b]));
    expect(byName["Força"].unlocked.map((l) => l.level)).toEqual([10, 25]);
    expect(byName["Força"].next?.level).toBe(40);
    // "Constituição" da ficha conta como Constituição Física; no máximo não há próximo marco.
    expect(byName["Constituição Física"].unlocked.map((l) => l.level)).toEqual([10, 20, 30, 50]);
    expect(byName["Constituição Física"].next).toBeUndefined();
    expect(byName["Coragem"].unlocked).toEqual([]);
    expect(byName["Intuição"].unlocked.map((l) => l.level)).toEqual([1, 10]);
    // Sem tabela de buffs (Agilidade) ou sem ganhos por nível (status mágicos): fica de fora.
    expect(byName["Constituição Mágica"]).toBeUndefined();
    expect(Object.keys(byName)).toHaveLength(4);
  });

  it("cartão com um campo por status liberado e os próximos marcos", () => {
    const cards = characterBuffsCards(vagro, status);
    const fields = cards.flatMap((c) => c.fields ?? []);
    expect(cards[0].title).toBe("✨ Buffs — Vagro");
    expect(cards[0].description).toBe("**8** ganhos liberados pelos status.");
    expect(fields.map((f) => f.name)).toEqual(["Força · 28", "Constituição Física · 50", "Intuição · 10", "🔒 Próximos marcos"]);
    expect(fields[0].value).toContain("**Nível 25 · Tremor de Músculos (Vantagem)**");
    expect(fields[3].value).toContain("Força **28** → nível 40 · Salto de poder (faltam 12)");
    expect(fields[3].value).toContain("Coragem **5** → nível 10 (faltam 5)");
    cards.forEach(expectWithinLimits);
  });

  it("personagem com tudo no máximo continua dentro dos limites do Discord", () => {
    const names = STATUS_BUFFS.map((s, i) => attr(i, s.name, 50));
    const cards = characterBuffsCards(vagro, { requisitos: names, rolagem: [] });
    expect(cards.length).toBeGreaterThan(1);
    cards.forEach(expectWithinLimits);
    // O Discord soma todos os cartões de uma mensagem no limite de 6000.
    for (const m of chunkMessages(cards)) expect(m.reduce((n, e) => n + embedSize(e), 0)).toBeLessThanOrEqual(6000);
    const text = cards.flatMap((c) => c.fields ?? []).map((f) => f.value).join("\n");
    for (const s of STATUS_BUFFS) for (const l of s.levels) for (const line of l.lines) expect(text).toContain(line);
  });

  it("sem status salvos avisa", () => {
    expect(characterBuffsCards(vagro, null)[0].description).toBe("Vagro ainda não tem status salvos no Grimório.");
  });
});
