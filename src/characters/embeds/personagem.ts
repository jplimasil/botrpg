import type { APIEmbed } from "discord.js";
import type { CharacterData, ListField } from "../kit/types/character.js";
import { coins, footer, num, plural, resourceSections, safe } from "./format.js";
import { packCards, type Section } from "./pack.js";

const LISTS: { key: ListField; label: string }[] = [
  { key: "habilidades", label: "✨ Habilidades" },
  { key: "passivas", label: "🔮 Passivas" },
  { key: "slots", label: "🎯 Slots" },
  { key: "buffs", label: "🛡️ Buffs" },
  { key: "debuffs", label: "☠️ Debuffs" },
  { key: "vantagens", label: "✅ Vantagens" },
  { key: "desvantagens", label: "⚠️ Desvantagens" },
  { key: "conquistas", label: "🏆 Conquistas" },
];

function profile(c: CharacterData): string {
  const { idade, altura, peso, porteFisico } = c.perfil;
  return [
    ["Idade", idade],
    ["Altura", altura],
    ["Peso", peso],
    ["Porte", porteFisico],
  ]
    .filter(([, v]) => v.trim())
    .map(([k, v]) => `${k} ${safe(v, 40)}`)
    .join(" · ");
}

export function equippedCount(c: CharacterData): number {
  return Object.values(c.equipment).filter((item) => item !== null).length;
}

/** Ficha completa (sem as Notas, que podem ter segredos). */
export function personagemCards(c: CharacterData, thumbnail?: string): APIEmbed[] {
  const header = [safe(c.raca), safe(c.classe), `Nível ${num(c.level)}`, `XP ${num(c.xp)}`].filter(Boolean).join(" · ");
  const perfil = profile(c);
  const sections: Section[] = [
    ...resourceSections(c),
    { name: "💰 Moedas", lines: [coins(c)], inline: true },
    { name: "🧍 Perfil", lines: perfil ? [perfil] : [], inline: true },
    ...LISTS.map(({ key, label }) => ({ name: label, lines: c[key].filter((v) => v.trim()).map((v) => `• ${safe(v)}`) })),
    {
      name: "📦 Resumo",
      lines: [
        `🎒 ${plural(c.backpack.length, "item", "itens")} na mochila · 🗡️ ${num(equippedCount(c))} equipados · 📖 ${plural(c.spells.length, "magia", "magias")}`,
      ],
    },
  ];
  return packCards({ title: `📜 ${safe(c.name)}`, descriptionLines: [header], footer: footer(c.name, "personagem"), thumbnail }, sections);
}
