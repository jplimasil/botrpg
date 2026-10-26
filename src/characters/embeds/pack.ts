import type { APIEmbed, APIEmbedField } from "discord.js";
import { clip } from "../../util/text.js";
import { COLOR } from "./format.js";

/** Limites do Discord para cartões (embeds). */
const LIMIT = { fieldValue: 1024, fieldName: 256, fields: 25, total: 6000, description: 4096, perMessage: 10 } as const;

export interface Section {
  name: string;
  lines: string[];
  inline?: boolean;
}

export interface CardHeader {
  title: string;
  /** Linhas da descrição; se passarem do limite, continuam nos cartões seguintes. */
  descriptionLines?: string[];
  footer?: string;
  /** Só o primeiro cartão leva a miniatura. */
  thumbnail?: string;
}

/** Caracteres que o Discord conta no limite total de um cartão. */
export function embedSize(e: APIEmbed): number {
  return (
    (e.title?.length ?? 0) +
    (e.description?.length ?? 0) +
    (e.footer?.text.length ?? 0) +
    (e.fields ?? []).reduce((n, f) => n + f.name.length + f.value.length, 0)
  );
}

/** Junta linhas em blocos de no máximo `max` caracteres, sem quebrar linhas. */
function chunkLines(lines: string[], max: number): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const raw of lines) {
    const line = clip(raw, max);
    if (current && current.length + 1 + line.length > max) {
      chunks.push(current);
      current = line;
    } else {
      current = current ? `${current}\n${line}` : line;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function toFields(sections: Section[]): APIEmbedField[] {
  return sections.flatMap((s) =>
    chunkLines(s.lines, LIMIT.fieldValue).map((value, i) => ({
      name: clip(i === 0 ? s.name : `${s.name} (cont.)`, LIMIT.fieldName),
      value,
      ...(s.inline ? { inline: true } : {}),
    })),
  );
}

/** Monta os cartões respeitando os limites do Discord: nada é cortado, o excesso vira "(cont.)". */
export function packCards(header: CardHeader, sections: Section[]): APIEmbed[] {
  const cards: APIEmbed[] = [];
  const open = (description?: string): APIEmbed => {
    const card: APIEmbed = { title: cards.length === 0 ? header.title : `${header.title} (cont.)`, color: COLOR };
    if (description) card.description = description;
    if (header.footer) card.footer = { text: header.footer };
    if (cards.length === 0 && header.thumbnail) card.thumbnail = { url: header.thumbnail };
    cards.push(card);
    return card;
  };

  const descriptions = chunkLines(header.descriptionLines ?? [], LIMIT.description);
  let card = open(descriptions[0]);
  for (const d of descriptions.slice(1)) card = open(d);

  for (const field of toFields(sections)) {
    const fields = card.fields ?? [];
    const full = fields.length >= LIMIT.fields || embedSize(card) + field.name.length + field.value.length > LIMIT.total;
    if (full) card = open();
    card.fields = [...(card.fields ?? []), field];
  }
  return cards;
}

export function chunkMessages(embeds: APIEmbed[], per: number = LIMIT.perMessage): APIEmbed[][] {
  const out: APIEmbed[][] = [];
  for (let i = 0; i < embeds.length; i += per) out.push(embeds.slice(i, i + per));
  return out;
}
