import { adjustResource, clampResource } from "../characters/kit/lib/resources.js";
import type { Resource } from "../characters/kit/types/character.js";
import { db } from "../firebase.js";
import { withTimeout } from "../util/withTimeout.js";

const TIMEOUT_MS = 10_000;

/** Recursos que os comandos de combate alteram. */
export type CombatResource = "hp" | "mp" | "energia";

export interface HpChange {
  before: number;
  after: number;
  max: number;
}

/**
 * Soma `delta` ao valor atual do recurso numa transação (dois golpes ao mesmo tempo não se perdem) e grava só esse campo,
 * com os mesmos limites do site (entre 0 e o máximo). Transações não usam cache: sem rede, falha.
 */
export async function applyResource(id: string, key: CombatResource, delta: number): Promise<HpChange> {
  const ref = db.doc(`characters/${id}`);
  const work = db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new Error(`Personagem não existe mais: ${id}`);
    const now = clampResource((snap.data() as Partial<Record<CombatResource, Resource>>)[key] ?? { current: 0, max: 1 });
    const next = adjustResource(now, delta);
    tx.update(ref, { [key]: next });
    return { before: now.current, after: next.current, max: next.max };
  });
  return withTimeout(work, TIMEOUT_MS);
}

export const applyHp = (id: string, delta: number): Promise<HpChange> => applyResource(id, "hp", delta);
