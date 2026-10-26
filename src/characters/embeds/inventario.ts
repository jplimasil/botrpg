import type { APIEmbed } from "discord.js";
import { slotLabel } from "../kit/lib/slots.js";
import type { CharacterData, InventoryItem } from "../kit/types/character.js";
import { coins, footer, MAX_DESCRIPTION, num, safe } from "./format.js";
import { equippedCount } from "./personagem.js";
import { packCards, type Section } from "./pack.js";

const describe = (item: InventoryItem) => {
  const text = safe(item.description, MAX_DESCRIPTION);
  return text ? ` — ${text}` : "";
};

/** Equipamentos por slot, mochila e moedas. */
export function inventarioCards(c: CharacterData, thumbnail?: string): APIEmbed[] {
  const empty = c.backpack.length === 0 && equippedCount(c) === 0;
  const equipped = Object.entries(c.equipment).map(([slot, item]) =>
    item ? `**${safe(slotLabel(slot), 60)}:** ${safe(item.name)}${describe(item)}` : `**${safe(slotLabel(slot), 60)}:** —`,
  );
  const backpack = c.backpack.map((item) => {
    const qty = typeof item.quantity === "number" ? ` ×${num(item.quantity)}` : "";
    return `• **${safe(item.name)}**${qty}${describe(item)}`;
  });
  const sections: Section[] = empty
    ? []
    : [
        { name: "🗡️ Equipado", lines: equipped },
        { name: `🎒 Mochila (${num(c.backpack.length)}/${num(c.capacidadeMochila ?? 0)})`, lines: backpack.length ? backpack : ["Vazia."] },
      ];
  sections.push({ name: "💰 Moedas", lines: [coins(c)] });
  return packCards(
    {
      title: `🎒 Inventário — ${safe(c.name)}`,
      descriptionLines: empty ? [`${safe(c.name)} não carrega nada.`] : [],
      footer: footer(c.name, "inventario"),
      thumbnail,
    },
    sections,
  );
}
