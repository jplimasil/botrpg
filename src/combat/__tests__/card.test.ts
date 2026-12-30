import { describe, expect, it } from "vitest";
import { hpCard } from "../card.js";

describe("hpCard", () => {
  it("dano: título com o que saiu, barra com (era X), dados e autor", () => {
    const card = hpCard({
      kind: "dano",
      name: "Vagro",
      change: { before: 1200, after: 1080, max: 2000 },
      amount: 120,
      line: "🎲 2d6+3: [4, 5] + 3 = **12**",
      author: "Jota",
      thumbnail: "attachment://retrato.png",
    });
    expect(card).toEqual({
      title: "💥 Vagro sofreu 120 de dano",
      color: 0xb33a3a,
      description: "❤️ ▰▰▰▰▰▱▱▱▱▱ 1.080/2.000 (era 1.200)\n🎲 2d6+3: [4, 5] + 3 = **12**",
      thumbnail: { url: "attachment://retrato.png" },
      footer: { text: "Aplicado por Jota · Grimório Arcano" },
    });
  });

  it("dano que zera a vida: caiu e o tamanho real do golpe", () => {
    const card = hpCard({ kind: "dano", name: "Vagro", change: { before: 30, after: 0, max: 100 }, amount: 500, line: null, author: "Jota" });
    expect(card.title).toBe("💥 Vagro sofreu 30 de dano");
    expect(card.description).toBe("❤️ ▱▱▱▱▱▱▱▱▱▱ 0/100 (era 30)\n☠️ **Vagro caiu!**\n(o golpe foi de 500)");
    expect(card.thumbnail).toBeUndefined();
  });

  it("cura além do máximo", () => {
    const card = hpCard({ kind: "cura", name: "Aya", change: { before: 80, after: 100, max: 100 }, amount: 50, line: null, author: "Jota" });
    expect(card.title).toBe("💚 Aya recuperou 20 de vida");
    expect(card.color).toBe(0x3fa35b);
    expect(card.description).toBe("❤️ ▰▰▰▰▰▰▰▰▰▰ 100/100 (era 80)\n✨ Vida cheia! (a cura foi de 50)");
  });

  it("protege markdown do nome", () => {
    const card = hpCard({ kind: "cura", name: "**Aya**", change: { before: 1, after: 2, max: 10 }, amount: 1, line: null, author: "x" });
    expect(card.title).toBe(String.raw`💚 \*\*Aya\*\* recuperou 1 de vida`);
  });

  it("mana: zerar não é cair, e mostra quanto foi pedido", () => {
    const card = hpCard({ kind: "gastarmana", name: "Aya", change: { before: 5, after: 0, max: 40 }, amount: 8, line: null, author: "Jota" });
    expect(card.title).toBe("💧 Aya gastou 5 de mana");
    expect(card.description).toBe("💧 ▱▱▱▱▱▱▱▱▱▱ 0/40 (era 5)\n🪫 Ficou sem mana! (o gasto era de 8)");
  });

  it("energia recuperada até encher", () => {
    const card = hpCard({ kind: "recuperarenergia", name: "Aya", change: { before: 5, after: 10, max: 10 }, amount: 8, line: null, author: "Jota" });
    expect(card.title).toBe("⚡ Aya recuperou 5 de energia");
    expect(card.description).toContain("✨ Energia cheia! (a recuperação foi de 8)");
  });
});
