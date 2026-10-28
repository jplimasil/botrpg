import type { APIEmbed } from "discord.js";
import { describe, expect, it } from "vitest";
import { chunkMessages, embedSize, packCards } from "../pack.js";

const header = { title: "🎒 Inventário — Preccis", footer: "rodapé", thumbnail: "attachment://retrato.png" };

describe("packCards", () => {
  it("divide uma seção longa em campos (cont.) sem perder nada", () => {
    const lines = Array.from({ length: 60 }, (_, i) => `• **Item ${i}** ×3 — ${"descrição ".repeat(5)}`);
    const [card, ...rest] = packCards(header, [{ name: "🎒 Mochila", lines }]);
    expect(rest).toHaveLength(0);
    const fields = card.fields ?? [];
    expect(fields.length).toBeGreaterThan(2);
    expect(fields[0].name).toBe("🎒 Mochila");
    expect(fields.slice(1).every((f) => f.name === "🎒 Mochila (cont.)")).toBe(true);
    expect(fields.every((f) => f.value.length <= 1024)).toBe(true);
    expect(fields.map((f) => f.value).join("\n")).toBe(lines.join("\n"));
  });

  it("abre outro cartão depois de 25 campos, sem miniatura e com título (cont.)", () => {
    const sections = Array.from({ length: 30 }, (_, i) => ({ name: `S${i}`, lines: ["x"] }));
    const cards = packCards(header, sections);
    expect(cards).toHaveLength(2);
    expect(cards[0].fields).toHaveLength(25);
    expect(cards[0].thumbnail).toEqual({ url: "attachment://retrato.png" });
    expect(cards[1].title).toBe("🎒 Inventário — Preccis (cont.)");
    expect(cards[1].thumbnail).toBeUndefined();
    expect(cards[1].fields?.[0].name).toBe("S25");
    expect(cards.every((c) => c.color === 0xc9a24d && c.footer?.text === "rodapé")).toBe(true);
  });

  it("nenhum cartão passa de 6000 caracteres", () => {
    const sections = Array.from({ length: 40 }, (_, i) => ({ name: `Seção ${i}`, lines: ["y".repeat(1000)] }));
    const cards = packCards(header, sections);
    expect(cards.length).toBeGreaterThan(5);
    expect(cards.every((c) => embedSize(c) <= 6000)).toBe(true);
    expect(cards.flatMap((c) => c.fields ?? [])).toHaveLength(40);
  });

  it("descrição longa continua em outros cartões", () => {
    const descriptionLines = Array.from({ length: 200 }, (_, i) => `**Personagem ${i}** — Raça · Classe · Nv ${i}`);
    const cards = packCards({ title: "📜 Personagens", descriptionLines }, []);
    expect(cards.length).toBeGreaterThan(1);
    expect(cards.every((c) => (c.description ?? "").length <= 4096)).toBe(true);
    expect(cards.map((c) => c.description).join("\n")).toBe(descriptionLines.join("\n"));
  });

  it("seção vazia não aparece; campos em linha mantêm o inline", () => {
    const [card] = packCards(header, [
      { name: "Vazia", lines: [] },
      { name: "❤️ Vida", lines: ["▰▰ 1/2"], inline: true },
    ]);
    expect(card.fields).toEqual([{ name: "❤️ Vida", value: "▰▰ 1/2", inline: true }]);
  });
});

describe("chunkMessages", () => {
  it("no máximo 10 cartões por mensagem", () => {
    const embeds: APIEmbed[] = Array.from({ length: 23 }, (_, i) => ({ title: `${i}` }));
    expect(chunkMessages(embeds).map((m) => m.length)).toEqual([10, 10, 3]);
  });

  it("o limite de 6000 caracteres vale para a soma dos cartões da mesma mensagem", () => {
    const card = (n: number): APIEmbed => ({ title: "t", description: "x".repeat(n - 1) });
    const messages = chunkMessages([card(5500), card(5500), card(300), card(200), card(5900)]);
    expect(messages.map((m) => m.map(embedSize))).toEqual([[5500], [5500, 300, 200], [5900]]);
    for (const m of messages) expect(m.reduce((n, e) => n + embedSize(e), 0)).toBeLessThanOrEqual(6000);
  });
});
