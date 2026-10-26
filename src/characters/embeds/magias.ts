import type { APIEmbed } from "discord.js";
import { categoryOf, effectOf } from "../kit/lib/spells.js";
import type { CharacterData, Spell, SpellCategory } from "../kit/types/character.js";
import { footer, MAX_DESCRIPTION, num, safe } from "./format.js";
import { packCards } from "./pack.js";

const CATEGORIES: { key: SpellCategory; label: string }[] = [
  { key: "Ataque", label: "⚔️ Ataque" },
  { key: "Defesa", label: "🛡️ Defesa" },
  { key: "Cura", label: "💚 Cura" },
  { key: "Passiva", label: "✨ Passiva" },
];

function line(s: Spell): string {
  const effect = effectOf(s);
  const parts = [
    `**${safe(s.name)}**`,
    effect ? `${effect.label} ${safe(effect.value, 40)}` : "",
    s.cost ? `${safe(s.cost.value, 20)} ${safe(s.cost.type, 20)}` : "",
  ].filter(Boolean);
  const description = safe(s.description, MAX_DESCRIPTION);
  return parts.join(" · ") + (description ? ` — ${description}` : "");
}

/** Magias conhecidas, agrupadas por categoria. */
export function magiasCards(c: CharacterData, thumbnail?: string): APIEmbed[] {
  const sections = CATEGORIES.map(({ key, label }) => {
    const spells = c.spells.filter((s) => categoryOf(s) === key);
    return { name: `${label} (${num(spells.length)})`, lines: spells.map(line) };
  });
  return packCards(
    {
      title: `📖 Magias — ${safe(c.name)} (${num(c.spells.length)})`,
      descriptionLines: c.spells.length ? [] : [`${safe(c.name)} ainda não conhece magias.`],
      footer: footer(c.name, "magias"),
      thumbnail,
    },
    sections,
  );
}
