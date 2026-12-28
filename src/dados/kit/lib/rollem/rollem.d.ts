// Copiado de necromancer-interactive-grimoire (src/lib/rollem/rollem.d.ts) — não editar; rode npm run sync-kit
export interface RollemResult {
  value: number | boolean;
  values: number[];
  /** Os dados em texto: `**x**` máximo/mínimo, `~~x~~` descartado. */
  pretties: string;
  label: string | null;
  depth: number;
  dice: number;
}
/** Lança se a rolagem não existe; `location === "CUSTOM"` quando a mensagem é do próprio motor. */
export function parse(input: string): RollemResult;
