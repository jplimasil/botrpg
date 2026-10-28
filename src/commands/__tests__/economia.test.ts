import { describe, expect, it, vi } from "vitest";
import { normalizeCharacter } from "../../characters/kit/lib/normalizeCharacter.js";
import type { CharacterData, MoedaKey } from "../../characters/kit/types/character.js";
import { moveCoins, moveItem } from "../../economy/move.js";
import { memoryLinkStore } from "../../links/store.js";
import { createEconomyCommands, parseGive } from "../economia.js";
import { createRankingCommand, findRanking, rankingLines } from "../ranking.js";
import { createRegistry, type MessageLike, type ReplyOptions } from "../registry.js";

const vagro = normalizeCharacter({
  id: "v1",
  name: "Vagro",
  level: 44,
  xp: 900,
  moedas: { ouro: 120, aco: 5, asteri: 1 },
  popularidade: { current: 30, max: 100 },
  backpack: [{ id: "i1", name: "Poção de Cura", quantity: 3 }],
});
const aya = normalizeCharacter({ id: "a1", name: "Aya", level: 61, xp: 900, moedas: { ouro: 10 } });
const ekom = normalizeCharacter({ id: "e1", name: "Ekom", level: 28, moedas: { ouro: 10 } });

function setup(linked = true) {
  const db = new Map<string, CharacterData>([vagro, aya, ekom].map((c) => [c.id, c]));
  const deps = {
    list: vi.fn(async () => [...db.values()]),
    links: memoryLinkStore(linked ? { u1: { characterId: "v1", linkedAt: "" } } : {}),
    // Mesmas regras da transação, sobre um "banco" em memória.
    transferCoins: vi.fn(async (from: string, to: string, coin: MoedaKey, amount: number) => {
      const r = moveCoins(db.get(from)!, db.get(to)!, coin, amount);
      if (r.kind === "ok") {
        db.set(from, { ...db.get(from)!, moedas: r.from });
        db.set(to, { ...db.get(to)!, moedas: r.to });
      }
      return r;
    }),
    transferItem: vi.fn(async (from: string, to: string, query: string, qty: number) => {
      const r = moveItem(db.get(from)!, db.get(to)!, query, qty, () => "novo");
      if (r.kind === "ok") {
        db.set(from, { ...db.get(from)!, backpack: r.from });
        db.set(to, { ...db.get(to)!, backpack: r.to });
      }
      return r;
    }),
  };
  const registry = createRegistry([...createEconomyCommands(deps), createRankingCommand(deps)], { cooldownMs: 0 });
  const run = async (content: string) => {
    const replies: ReplyOptions[] = [];
    const msg: MessageLike = {
      author: { id: "u1", bot: false, username: "jota" },
      member: { displayName: "Jota" },
      content,
      channelId: "ch1",
      channel: { sendTyping: vi.fn(async () => undefined), send: vi.fn(async () => undefined) },
      reply: vi.fn(async (o: ReplyOptions) => void replies.push(o)),
    };
    await registry.handle(msg);
    return replies[0];
  };
  return { db, deps, run };
}

describe("!pagar", () => {
  it("paga do personagem da conta e mostra os saldos", async () => {
    const { db, deps, run } = setup();
    const reply = await run("!pagar aya 50 ouro");
    expect(deps.transferCoins).toHaveBeenCalledWith("v1", "a1", "ouro", 50);
    const [card] = reply.embeds ?? [];
    expect(card.title).toBe("💰 Vagro pagou 50 ouro para Aya");
    expect(card.description).toBe("**Vagro**: 120 → 70 ouro\n**Aya**: 10 → 60 ouro");
    expect(card.footer?.text).toBe("Feito por Jota · Grimório Arcano");
    expect(db.get("a1")!.moedas.ouro).toBe(60);
  });

  it("sem moeda é ouro; aço com acento; 1.000 com ponto", async () => {
    const { deps, run } = setup();
    await run("!pagar aya 7");
    expect(deps.transferCoins).toHaveBeenLastCalledWith("v1", "a1", "ouro", 7);
    await run("!pagar aya 5 Aço");
    expect(deps.transferCoins).toHaveBeenLastCalledWith("v1", "a1", "aco", 5);
    await run("!pagar aya 1.000 asteri");
    expect(deps.transferCoins).toHaveBeenLastCalledWith("v1", "a1", "asteri", 1000);
  });

  it("saldo insuficiente não grava nada", async () => {
    const { db, run } = setup();
    expect((await run("!pagar aya 500 ouro")).content).toBe("Vagro só tem 120 ouro.");
    expect(db.get("v1")!.moedas.ouro).toBe(120);
  });

  it("uso errado, sem !eu sou e para si mesmo", async () => {
    const { deps, run } = setup();
    expect((await run("!pagar aya")).content).toMatch(/^Use `!pagar/);
    expect((await run("!pagar aya 0")).content).toMatch(/^Use `!pagar/);
    expect((await run("!pagar aya -5")).content).toMatch(/^Use `!pagar/);
    expect((await run("!pagar vagro 5")).content).toBe("Vagro não pode pagar para si mesmo.");
    expect((await setup(false).run("!pagar aya 5")).content).toBe("Para pagar, primeiro diga quem você é com `!eu sou NomeDoPersonagem`.");
    expect(deps.transferCoins).not.toHaveBeenCalled();
  });

  it("falha do Grimório avisa que nada mudou", async () => {
    const { deps, run } = setup();
    deps.transferCoins.mockRejectedValueOnce(new Error("rede"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect((await run("!pagar aya 5")).content).toBe("Não consegui salvar no Grimório agora. Nada foi alterado.");
  });
});

describe("!dar", () => {
  it("separa quantidade, item e quem recebe", () => {
    expect(parseGive("poção de cura para aya")).toEqual({ quantity: 1, item: "poção de cura", target: "aya" });
    expect(parseGive("2 poção aya")).toEqual({ quantity: 2, item: "poção", target: "aya" });
    expect(parseGive("espada para Mestre das Sombras")).toEqual({ quantity: 1, item: "espada", target: "Mestre das Sombras" });
    expect(parseGive("aya")).toBeNull();
    expect(parseGive("0 poção aya")).toBeNull();
  });

  it("passa o item e mostra o cartão", async () => {
    const { db, run } = setup();
    const reply = await run("!dar 2 poção de cura para aya");
    expect(reply.embeds?.[0].title).toBe("🎁 Vagro deu 2× Poção de Cura para Aya");
    expect(db.get("v1")!.backpack[0].quantity).toBe(1);
    expect(db.get("a1")!.backpack).toEqual([{ id: "novo", name: "Poção de Cura", quantity: 2 }]);
  });

  it("respostas de item inexistente e quantidade demais", async () => {
    const { run } = setup();
    expect((await run("!dar machado aya")).content).toBe("Não encontrei “machado” na mochila de Vagro.");
    expect((await run("!dar 9 poção aya")).content).toBe("Vagro só tem 3× Poção de Cura.");
  });
});

describe("!ranking", () => {
  it("ordena, divide empates e usa medalhas", () => {
    expect(rankingLines([vagro, aya, ekom], findRanking("xp")!)).toEqual([
      "🥇 **Aya** — 900 xp",
      "🥇 **Vagro** — 900 xp",
      "🥉 **Ekom** — 0 xp",
    ]);
  });

  it("por nível sem campo; aceita acento e apelidos", async () => {
    const { run } = setup();
    const card = (await run("!ranking")).embeds?.[0];
    expect(card?.title).toBe("🏆 Ranking — Nível");
    expect(card?.description).toBe("🥇 **Aya** — nível 61\n🥈 **Vagro** — nível 44\n🥉 **Ekom** — nível 28");
    expect((await run("!ranking AÇO")).embeds?.[0].title).toBe("🏆 Ranking — Aço");
    expect((await run("!top pop")).embeds?.[0].title).toBe("🏆 Ranking — Popularidade");
    expect((await run("!ranking força")).content).toMatch(/^Não conheço esse ranking/);
  });
});
