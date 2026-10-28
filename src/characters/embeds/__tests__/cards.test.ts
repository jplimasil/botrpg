import type { APIEmbed } from "discord.js";
import { describe, expect, it } from "vitest";
import { normalizeCharacter } from "../../kit/lib/normalizeCharacter.js";
import { inventarioCards } from "../inventario.js";
import { magiasCards } from "../magias.js";
import { personagemCards } from "../personagem.js";
import { personagensCards } from "../personagens.js";
import { statusCards } from "../status.js";
import { preccis, status, vazio } from "./fixtures.js";

const THUMB = "attachment://retrato.png";
const names = (cards: APIEmbed[]) => cards.flatMap((c) => c.fields ?? []).map((f) => f.name);
const field = (cards: APIEmbed[], name: string) => cards.flatMap((c) => c.fields ?? []).find((f) => f.name === name)?.value;

describe("!personagem", () => {
  const cards = personagemCards(preccis, THUMB);

  it("cabeçalho, miniatura e rodapé", () => {
    expect(cards).toHaveLength(1);
    expect(cards[0].title).toBe("📜 Preccis");
    expect(cards[0].description).toBe("Superior · Todas · Nível 666 · XP 99.999.999.999");
    expect(cards[0].thumbnail).toEqual({ url: THUMB });
    expect(cards[0].footer?.text).toBe("Grimório Arcano · !status Preccis · !inventario Preccis · !magias Preccis · !meusbuffs Preccis");
  });

  it("todas as seções, na ordem", () => {
    expect(names(cards)).toEqual([
      "❤️ Vida", "💧 Mana", "⚡ Energia", "🌌 Cosmos", "⭐ Popularidade", "💰 Moedas", "🧍 Perfil",
      "✨ Habilidades", "🔮 Passivas", "🎯 Slots", "🛡️ Buffs", "☠️ Debuffs", "✅ Vantagens", "⚠️ Desvantagens", "🏆 Conquistas",
      "📦 Resumo",
    ]);
  });

  it("valores formatados (recurso limitado ao máximo, como no site)", () => {
    expect(field(cards, "❤️ Vida")).toBe("▰▰▰▰▰▰▰▰▰▰ 16.494.949/16.494.949");
    expect(field(cards, "⭐ Popularidade")).toBe("▱▱▱▱▱▱▱▱▱▱ 0/100");
    expect(field(cards, "💰 Moedas")).toBe("100 ouro · 0 aço · 0 asteri");
    expect(field(cards, "🧍 Perfil")).toBe("Idade 255 · Altura 12.75 · Peso 700 · Porte Médio");
    expect(field(cards, "✨ Habilidades")).toBe("• Invocar Esqueleto\n• Toque da Morte");
    expect(field(cards, "📦 Resumo")).toBe("🎒 3 itens na mochila · 🗡️ 4 equipados · 📖 3 magias");
  });

  it("nunca mostra as Notas", () => {
    expect(JSON.stringify(cards)).not.toContain("SEGREDO DO MESTRE");
  });

  it("ficha vazia: sem seções vazias, sem miniatura, singular/plural certo", () => {
    const empty = personagemCards(vazio);
    expect(empty[0].description).toBe("Nível 1 · XP 0");
    expect(empty[0].thumbnail).toBeUndefined();
    expect(names(empty)).toEqual(["❤️ Vida", "💧 Mana", "⚡ Energia", "🌌 Cosmos", "⭐ Popularidade", "💰 Moedas", "📦 Resumo"]);
    expect(field(empty, "📦 Resumo")).toBe("🎒 0 itens na mochila · 🗡️ 0 equipados · 📖 0 magias");
    const one = normalizeCharacter({ id: "o", name: "Um", backpack: [{ name: "x" }], spells: [{ name: "y" }] });
    expect(field(personagemCards(one), "📦 Resumo")).toBe("🎒 1 item na mochila · 🗡️ 0 equipados · 📖 1 magia");
  });

  it("protege markdown vindo da ficha", () => {
    const evil = normalizeCharacter({ id: "e", name: "**Mal**", habilidades: ["__x__"] });
    const c = personagemCards(evil);
    expect(c[0].title).toBe(String.raw`📜 \*\*Mal\*\*`);
    expect(field(c, "✨ Habilidades")).toBe(String.raw`• \_\_x\_\_`);
  });
});

describe("!personagens", () => {
  it("lista em ordem alfabética com raça, classe e nível", () => {
    const [card] = personagensCards([preccis, normalizeCharacter({ id: "a", name: "Aya", raca: "Elfa", classe: "Maga", level: 3 })]);
    expect(card.title).toBe("📜 Personagens do Grimório (2)");
    expect(card.description).toBe("**Aya** — Elfa · Maga · Nv 3\n**Preccis** — Superior · Todas · Nv 666");
    expect(card.footer?.text).toBe("Use !personagem Nome para ver a ficha completa.");
  });

  it("sem personagens", () => {
    expect(personagensCards([])[0].description).toBe("Nenhum personagem no Grimório ainda.");
  });
});

describe("!status", () => {
  it("recursos e atributos com total de pontos por grupo", () => {
    const cards = statusCards(preccis, status, THUMB);
    expect(cards[0].title).toBe("📊 Status — Preccis");
    expect(cards[0].thumbnail).toEqual({ url: THUMB });
    expect(cards[0].footer?.text).toBe("Grimório Arcano · !personagem Preccis · !inventario Preccis · !magias Preccis · !meusbuffs Preccis");
    expect(names(cards)).toEqual(["❤️ Vida", "💧 Mana", "⚡ Energia", "🌌 Cosmos", "⭐ Popularidade", "📐 Requisitos", "🎲 Rolagem"]);
    expect(field(cards, "📐 Requisitos")).toBe("Força **37**\nAgilidade **10**\nTotal: **47 pontos**");
    expect(field(cards, "🎲 Rolagem")).toBe("Instinto **1.200**\nTotal: **1.200 pontos**");
  });

  it("grupo sem atributos e personagem sem status salvos", () => {
    expect(field(statusCards(preccis, { requisitos: [], rolagem: [] }), "🎲 Rolagem")).toBe("Sem atributos.");
    const none = statusCards(preccis, null);
    expect(names(none).slice(5)).toEqual(["📐 Atributos"]);
    expect(field(none, "📐 Atributos")).toBe("Preccis ainda não tem status salvos no Grimório.");
  });
});

describe("!inventario", () => {
  const cards = inventarioCards(preccis, THUMB);

  it("equipado por slot (rótulo do site), mochila com quantidade e moedas", () => {
    expect(cards[0].title).toBe("🎒 Inventário — Preccis");
    expect(cards[0].footer?.text).toBe("Grimório Arcano · !personagem Preccis · !status Preccis · !magias Preccis · !meusbuffs Preccis");
    expect(names(cards)).toEqual(["🗡️ Equipado", "🎒 Mochila (3/12)", "💰 Moedas"]);
    expect(field(cards, "🗡️ Equipado")).toBe(
      "**Arma:** Cajado — Um simples cajado de madeira\n**Acessório:** Amuleto — Amuleto de proteção básico\n" +
        "**Armadura:** Túnica — Túnica simples de pano\n**Botas maluca:** bota — maluca\n**Anel:** —",
    );
    expect(field(cards, "🎒 Mochila (3/12)")).toBe(
      "• **Poção de Cura** ×3 — Recupera 5 pontos de vida\n• **Poção de Mana** ×2 — Recupera 5 pontos de mana\n• **pocao de mana** — 3",
    );
  });

  it("corta descrições longas em 150 caracteres", () => {
    const c = normalizeCharacter({ id: "l", name: "L", backpack: [{ name: "Livro", description: "d".repeat(400) }] });
    expect(field(inventarioCards(c), "🎒 Mochila (1/12)")).toBe(`• **Livro** — ${"d".repeat(149)}…`);
  });

  it("sem nada", () => {
    const cards = inventarioCards(vazio);
    expect(cards[0].description).toBe("Vazio não carrega nada.");
    expect(names(cards)).toEqual(["💰 Moedas"]);
  });

  it("mochila com 60 itens se divide sem perder nenhum", () => {
    const backpack = Array.from({ length: 60 }, (_, i) => ({ name: `Item ${i}`, quantity: i + 1, description: "uma descrição de tamanho médio" }));
    const cards = inventarioCards(normalizeCharacter({ id: "m", name: "Mula", backpack, capacidadeMochila: 36 }));
    const mochila = cards.flatMap((c) => c.fields ?? []).filter((f) => f.name.startsWith("🎒 Mochila"));
    expect(mochila.length).toBeGreaterThan(1);
    expect(mochila[1].name).toBe("🎒 Mochila (60/36) (cont.)");
    expect(mochila.map((f) => f.value).join("\n").split("\n")).toHaveLength(60);
  });
});

describe("!magias", () => {
  it("agrupadas por categoria, com efeito, custo e descrição", () => {
    const cards = magiasCards(preccis, THUMB);
    expect(cards[0].title).toBe("📖 Magias — Preccis (3)");
    expect(cards[0].footer?.text).toBe("Grimório Arcano · !personagem Preccis · !status Preccis · !inventario Preccis · !meusbuffs Preccis");
    expect(names(cards)).toEqual(["⚔️ Ataque (2)", "💚 Cura (1)"]);
    expect(field(cards, "⚔️ Ataque (2)")).toBe("**Drenar Vida** — Drena 5 pontos de vida do alvo\n**Raio** · Dano 2d6 · 5 mana");
    expect(field(cards, "💚 Cura (1)")).toBe("**Cura Leve** · Cura 1d8 · 2 energia");
  });

  it("aceita efeito e descrição salvos como número (formato real do Firestore)", () => {
    const ekom = normalizeCharacter({
      id: "e",
      name: "Ekom",
      spells: [
        { id: "x", name: "Explosão", damage: 15000, cost: { type: "energia", value: 100 } },
        { id: "y", name: "Faísca", damage: 0, cost: { value: 0, type: "mana" }, description: 42 },
      ],
      backpack: [{ name: "Moeda rara", description: 3, quantity: 2 }],
    });
    expect(field(magiasCards(ekom), "⚔️ Ataque (2)")).toBe("**Explosão** · Dano 15.000 · 100 energia\n**Faísca** · 0 mana — 42");
    expect(field(inventarioCards(ekom), "🎒 Mochila (1/12)")).toBe("• **Moeda rara** ×2 — 3");
  });

  it("sem magias", () => {
    expect(magiasCards(vazio)[0].description).toBe("Vazio ainda não conhece magias.");
  });
});
