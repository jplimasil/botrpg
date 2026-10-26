// Copiado de necromancer-interactive-grimoire (src/lib/slots.ts) — não editar; rode npm run sync-kit
/** Nomes em português dos slots padrão (as chaves continuam as mesmas nos dados). */
const DEFAULT_SLOT_LABELS: Record<string, string> = {
  weapon: "Arma",
  armor: "Armadura",
  accessory: "Acessório",
};

/**
 * Só para exibição: "weapon" -> "Arma"; "anel_1712345678901" -> "Anel" (sufixo de data,
 * 13 dígitos, usado para evitar chaves repetidas); "anel_2" -> "Anel 2"; "mao_esquerda" -> "Mao esquerda".
 */
export function slotLabel(slot: string): string {
  const known = DEFAULT_SLOT_LABELS[slot];
  if (known) return known;
  const text = slot.replace(/_\d{13}$/, "").replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
