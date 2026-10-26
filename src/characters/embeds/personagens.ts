import type { APIEmbed } from "discord.js";
import type { CharacterData } from "../kit/types/character.js";
import { num, safe } from "./format.js";
import { packCards } from "./pack.js";

/** Lista de todos os personagens, em ordem alfabética. */
export function personagensCards(list: CharacterData[]): APIEmbed[] {
  const sorted = [...list].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const lines = sorted.map((c) => `**${safe(c.name)}** — ${[safe(c.raca), safe(c.classe), `Nv ${num(c.level)}`].filter(Boolean).join(" · ")}`);
  return packCards(
    {
      title: `📜 Personagens do Grimório (${num(list.length)})`,
      descriptionLines: lines.length ? lines : ["Nenhum personagem no Grimório ainda."],
      footer: "Use !personagem Nome para ver a ficha completa.",
    },
    [],
  );
}
