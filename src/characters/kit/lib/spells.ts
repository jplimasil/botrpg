// Copiado de necromancer-interactive-grimoire (src/lib/spells.ts) — não editar; rode npm run sync-kit
import type { Spell, SpellCategory } from "../types/character.js";

/** Magias sem categoria contam como "Ataque". */
export const categoryOf = (s: Spell): SpellCategory => s.category ?? "Ataque";

export function effectOf(s: Spell): { label: string; value: string } | null {
  const cat = categoryOf(s);
  const value = cat === "Ataque" ? s.damage : cat === "Cura" ? s.healing : cat === "Defesa" ? s.defense : undefined;
  const label = cat === "Ataque" ? "Dano" : cat === "Cura" ? "Cura" : "Defesa";
  return value ? { label, value } : null;
}
