import type { APIEmbed } from "discord.js";
import type { CharacterData, CharacterStatus, StatusAttribute } from "../kit/types/character.js";
import { footer, num, resourceSections, safe } from "./format.js";
import { packCards, type Section } from "./pack.js";

function group(attrs: StatusAttribute[]): string[] {
  if (attrs.length === 0) return ["Sem atributos."];
  const total = attrs.reduce((n, a) => n + a.value, 0);
  return [...attrs.map((a) => `${safe(a.name)} **${num(a.value)}**`), `Total: **${num(total)} pontos**`];
}

/** Recursos e atributos (Requisitos e Rolagem) com o total de pontos de cada grupo. */
export function statusCards(c: CharacterData, status: CharacterStatus | null, thumbnail?: string): APIEmbed[] {
  const attributes: Section[] = status
    ? [
        { name: "📐 Requisitos", lines: group(status.requisitos) },
        { name: "🎲 Rolagem", lines: group(status.rolagem) },
      ]
    : [{ name: "📐 Atributos", lines: [`${safe(c.name)} ainda não tem status salvos no Grimório.`] }];
  return packCards(
    { title: `📊 Status — ${safe(c.name)}`, footer: footer(c.name, "status"), thumbnail },
    [...resourceSections(c), ...attributes],
  );
}
