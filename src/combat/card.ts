import type { APIEmbed } from "discord.js";
import { bar, num, safe } from "../characters/embeds/format.js";
import type { HpChange } from "./hp.js";

export type HpKind = "dano" | "cura" | "gastarmana" | "recuperarmana" | "gastarenergia" | "recuperarenergia";

interface Look {
  color: number;
  /** Ícone da barra e do título. */
  bar: string;
  icon: string;
  /** Frase do título, depois do nome. */
  did: (n: string) => string;
  /** Quando zera (só para o que gasta). */
  emptied?: (who: string) => string;
  /** Quando o pedido foi maior do que o que mudou. */
  excess: (n: string) => string;
}

const gastar = (icon: string, color: number, nome: string): Look => ({
  color,
  bar: icon,
  icon,
  did: (n) => `gastou ${n} de ${nome}`,
  excess: (n) => `🪫 Ficou sem ${nome}! (o gasto era de ${n})`,
});

const recuperar = (icon: string, color: number, nome: string, cheia: string): Look => ({
  color,
  bar: icon,
  icon,
  did: (n) => `recuperou ${n} de ${nome}`,
  excess: (n) => `✨ ${cheia} cheia! (a recuperação foi de ${n})`,
});

const LOOKS: Record<HpKind, Look> = {
  dano: {
    color: 0xb33a3a,
    bar: "❤️",
    icon: "💥",
    did: (n) => `sofreu ${n} de dano`,
    emptied: (who) => `☠️ **${who} caiu!**`,
    excess: (n) => `(o golpe foi de ${n})`,
  },
  cura: {
    color: 0x3fa35b,
    bar: "❤️",
    icon: "💚",
    did: (n) => `recuperou ${n} de vida`,
    excess: (n) => `✨ Vida cheia! (a cura foi de ${n})`,
  },
  gastarmana: gastar("💧", 0x6a9fe8, "mana"),
  recuperarmana: recuperar("💧", 0x6a9fe8, "mana", "Mana"),
  gastarenergia: gastar("⚡", 0xe08a2e, "energia"),
  recuperarenergia: recuperar("⚡", 0xe08a2e, "energia", "Energia"),
};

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

/** Cartão do resultado de !dano, !cura e dos comandos de mana e energia: o que mudou de fato, a barra nova e quem aplicou. */
export function hpCard({ kind, name, change, amount, line, author, thumbnail }: HpCardInput): APIEmbed {
  const look = LOOKS[kind];
  const who = safe(name);
  const applied = Math.abs(change.after - change.before);
  const lines = [`${look.bar} ${bar({ current: change.after, max: change.max })} (era ${num(change.before)})`];
  if (line) lines.push(line);
  if (look.emptied && change.after === 0) lines.push(look.emptied(who));
  if (amount > applied) lines.push(look.excess(num(amount)));
  const card: APIEmbed = {
    title: `${look.icon} ${who} ${look.did(num(applied))}`,
    color: look.color,
    description: lines.join("\n"),
  };
  if (thumbnail) card.thumbnail = { url: thumbnail };
  card.footer = { text: `Aplicado por ${author} · Grimório Arcano` };
  return card;
}
