import type { APIEmbed } from "discord.js";
import { footer, num, safe } from "../characters/embeds/format.js";
import { packCards, type Section } from "../characters/embeds/pack.js";
import type { CharacterData, CharacterStatus } from "../characters/kit/types/character.js";
import { normalize } from "../scenarios/find.js";
import { STATUS_BUFFS, type BuffGroup, type BuffLevel, type StatusBuffs } from "./data.js";

const GROUPS: { group: BuffGroup; label: string }[] = [
  { group: "Requisitos", label: "📐 Requisitos" },
  { group: "Status mágicos", label: "🔮 Status mágicos" },
  { group: "Rolagem", label: "🎲 Rolagem" },
];

const FOOTER = "Grimório Arcano · !buffs <status>";
export const BUFFS_USAGE = "Use `!buffs NomeDoStatus` (ex.: `!buffs força`) ou só `!buffs` para ver a lista.";

const groupLabel = (g: BuffGroup) => GROUPS.find((x) => x.group === g)!.label;

/** Subitens (◦) e avisos (⚠️) já trazem o próprio marcador. */
const bullet = (line: string) => (/^(◦|⚠️)/.test(line) ? ` ${line}` : `• ${line}`);

function levelName(l: BuffLevel): string {
  return [`Nível ${l.level}`, l.title && ` · ${l.title}`, l.kind && ` (${l.kind})`].filter(Boolean).join("");
}

/** Lista de todos os status com os níveis em que liberam algo. */
export function buffsListCards(list: readonly StatusBuffs[] = STATUS_BUFFS): APIEmbed[] {
  const sections: Section[] = GROUPS.map(({ group, label }) => ({
    name: label,
    lines: list
      .filter((s) => s.group === group)
      .map((s) => `**${s.name}** · ${s.levels.length > 0 ? `níveis ${s.levels.map((l) => l.level).join(", ")}` : "sem ganhos por nível ainda"}`),
  })).filter((s) => s.lines.length > 0);
  return packCards({ title: "✨ Buffs dos Status", descriptionLines: [BUFFS_USAGE], footer: FOOTER }, sections);
}

/** Todos os ganhos de um status, um campo por nível (o excesso continua em outros cartões). */
export function buffsCards(s: StatusBuffs): APIEmbed[] {
  const levels: Section[] =
    s.levels.length > 0
      ? s.levels.map((l) => ({ name: levelName(l), lines: l.lines.map(bullet) }))
      : [{ name: "Ganhos por nível", lines: ["Nenhum por enquanto."] }];
  return packCards(
    { title: `✨ Buffs — ${s.name}`, descriptionLines: [`*${groupLabel(s.group)}*`, ...(s.notes ?? [])], footer: FOOTER },
    levels,
  );
}

export interface CharacterBuffs {
  status: StatusBuffs;
  value: number;
  unlocked: BuffLevel[];
  next?: BuffLevel;
}

/** Cruza os atributos da ficha (pelo nome ou apelido) com os marcos de cada status. */
export function characterBuffs(status: CharacterStatus, list: readonly StatusBuffs[] = STATUS_BUFFS): CharacterBuffs[] {
  const values = new Map([...status.requisitos, ...status.rolagem].map((a) => [normalize(a.name), a.value]));
  return list.flatMap((s) => {
    const value = [s.name, ...(s.aliases ?? [])].map((n) => values.get(normalize(n))).find((v) => v !== undefined);
    if (value === undefined || s.levels.length === 0) return [];
    return [{ status: s, value, unlocked: s.levels.filter((l) => value >= l.level), next: s.levels.find((l) => value < l.level) }];
  });
}

/** Os ganhos que o personagem já liberou, agrupados por status, e os próximos marcos. */
export function characterBuffsCards(c: CharacterData, status: CharacterStatus | null, thumbnail?: string): APIEmbed[] {
  const header = { title: `✨ Buffs — ${safe(c.name)}`, footer: footer(c.name, "meusbuffs"), thumbnail };
  if (!status) return packCards({ ...header, descriptionLines: [`${safe(c.name)} ainda não tem status salvos no Grimório.`] }, []);

  const all = characterBuffs(status);
  const total = all.reduce((n, b) => n + b.unlocked.length, 0);
  const unlocked: Section[] = all
    .filter((b) => b.unlocked.length > 0)
    .map((b) => ({
      name: `${b.status.name} · ${num(b.value)}`,
      lines: b.unlocked.flatMap((l) => [`**${levelName(l)}**`, ...l.lines.map(bullet)]),
    }));
  const next = all
    .filter((b) => b.next)
    .map((b) => `${b.status.name} **${num(b.value)}** → nível ${b.next!.level}${b.next!.title ? ` · ${b.next!.title}` : ""} (faltam ${num(b.next!.level - b.value)})`);

  const summary = total > 0 ? `**${num(total)}** ${total === 1 ? "ganho liberado" : "ganhos liberados"} pelos status.` : "Nenhum ganho liberado ainda.";
  return packCards({ ...header, descriptionLines: [summary] }, [
    ...unlocked,
    ...(next.length > 0 ? [{ name: "🔒 Próximos marcos", lines: next }] : []),
  ]);
}
