import type { APIEmbed } from "discord.js";
import { bar, num, safe } from "../characters/embeds/format.js";
import type { HpChange } from "./hp.js";

export type HpKind = "dano" | "cura";

const COLORS: Record<HpKind, number> = { dano: 0xb33a3a, cura: 0x3fa35b };

export interface HpCardInput {
  kind: HpKind;
  name: string;
  change: HpChange;
  /** Valor pedido (número ou total dos dados), que pode ser maior do que o que realmente mudou. */
  amount: number;
  line: string | null;
  author: string;
  thumbnail?: string;
}

/** Cartão do resultado de !dano / !cura: o que mudou de fato, a barra nova e quem aplicou. */
export function hpCard({ kind, name, change, amount, line, author, thumbnail }: HpCardInput): APIEmbed {
  const who = safe(name);
  const applied = Math.abs(change.after - change.before);
  const lines = [`❤️ ${bar({ current: change.after, max: change.max })} (era ${num(change.before)})`];
  if (line) lines.push(line);
  if (kind === "dano") {
    if (change.after === 0) lines.push(`☠️ **${who} caiu!**`);
    if (amount > applied) lines.push(`(o golpe foi de ${num(amount)})`);
  } else if (amount > applied) {
    lines.push(`✨ Vida cheia! (a cura foi de ${num(amount)})`);
  }
  const card: APIEmbed = {
    title: kind === "dano" ? `💥 ${who} sofreu ${num(applied)} de dano` : `💚 ${who} recuperou ${num(applied)} de vida`,
    color: COLORS[kind],
    description: lines.join("\n"),
  };
  if (thumbnail) card.thumbnail = { url: thumbnail };
  card.footer = { text: `Aplicado por ${author} · Grimório Arcano` };
  return card;
}
