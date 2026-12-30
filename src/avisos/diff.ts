import { characterBuffs } from "../buffs/cards.js";
import { num, safe } from "../characters/embeds/format.js";
import type { CharacterData, CharacterStatus, Resource } from "../characters/kit/types/character.js";

/** Faixas de vida baixa, da pior para a melhor: o aviso sai quando a vida entra numa faixa pior. */
const HP_BANDS = [
  { max: 0, line: (name: string) => `☠️ ${name} caiu (0 de vida)` },
  { max: 10, line: (name: string, pct: number) => `💀 ${name} está com ${pct}% de vida` },
  { max: 25, line: (name: string, pct: number) => `🩸 ${name} está com ${pct}% de vida` },
] as const;

/** Porcentagem inteira da vida; acima de 0 nunca aparece como 0%. */
export function hpPercent({ current, max }: Resource): number {
  if (max <= 0 || current <= 0) return 0;
  return Math.max(1, Math.floor((current / max) * 100));
}

/** Índice da faixa em HP_BANDS (0 = caído); fora de todas = HP_BANDS.length. */
function hpBand(hp: Resource): number {
  if (hp.max <= 0) return HP_BANDS.length;
  const pct = hp.current <= 0 ? 0 : (hp.current / hp.max) * 100;
  const i = HP_BANDS.findIndex((b) => pct <= b.max);
  return i === -1 ? HP_BANDS.length : i;
}

const key = (s: string) => s.trim().toLowerCase();

/**
 * Avisos do que mudou na ficha: subida de nível, conquistas novas e vida de personagem de jogador
 * entrando numa faixa baixa (25% e 10%). A queda (0 de vida) é outro aviso: ver diffQueda.
 */
export function diffCharacter(before: CharacterData, after: CharacterData): string[] {
  const name = `**${safe(after.name)}**`;
  const lines: string[] = [];

  if (after.level > before.level) lines.push(`📈 ${name} subiu para o nível ${num(after.level)}`);

  const had = new Set(before.conquistas.map(key));
  for (const c of after.conquistas) {
    if (c.trim() && !had.has(key(c))) lines.push(`🏆 ${name} ganhou a conquista **${safe(c)}**`);
  }

  // NPC (sem dono) não avisa: a porcentagem de vida dos monstros é segredo do Mestre.
  const band = hpBand(after.hp);
  if (band < hpBand(before.hp) && after.ownerId && band > 0) lines.push(HP_BANDS[band].line(name, hpPercent(after.hp)));

  return lines;
}

/** Aviso de quem acabou de chegar a 0 de vida (jogador ou NPC). */
export function diffQueda(before: CharacterData, after: CharacterData): string[] {
  return hpBand(after.hp) === 0 && hpBand(before.hp) > 0 ? [HP_BANDS[0].line(`**${safe(after.name)}**`)] : [];
}

/** Aviso dos status que subiram, todos numa linha. */
export function diffValores(name: string, before: CharacterStatus, after: CharacterStatus): string[] {
  const antes = new Map([...before.requisitos, ...before.rolagem].map((a) => [key(a.name), a.value]));
  const subiram = [...after.requisitos, ...after.rolagem].flatMap((a) => {
    const era = antes.get(key(a.name));
    return era !== undefined && a.value > era ? [`${safe(a.name)} (${num(era)} → ${num(a.value)})`] : [];
  });
  return subiram.length > 0 ? [`💪 **${safe(name)}** aumentou ${subiram.join(", ")}`] : [];
}

/** Avisos dos marcos de buff que o personagem acabou de alcançar (ver !meusbuffs). */
export function diffStatus(name: string, before: CharacterStatus, after: CharacterStatus): string[] {
  const had = new Map(characterBuffs(before).map((b) => [b.status.name, new Set(b.unlocked.map((l) => l.level))]));
  return characterBuffs(after).flatMap((b) =>
    b.unlocked
      .filter((l) => !had.get(b.status.name)?.has(l.level))
      .map((l) => {
        const what = l.title ?? `${l.kind ?? "Ganho"} de ${b.status.name}`;
        return `🔓 **${safe(name)}** liberou **${what}** (${b.status.name} ${l.level})`;
      }),
  );
}
