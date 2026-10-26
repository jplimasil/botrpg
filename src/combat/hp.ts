import { doc, runTransaction } from "firebase/firestore";
import { adjustResource, clampResource } from "../characters/kit/lib/resources.js";
import { db } from "../firebase.js";
import { withTimeout } from "../util/withTimeout.js";

const TIMEOUT_MS = 10_000;

export interface HpChange {
  before: number;
  after: number;
  max: number;
}

/**
 * Soma `delta` à vida atual numa transação (dois golpes ao mesmo tempo não se perdem) e grava só o `hp`,
 * com os mesmos limites do site (entre 0 e o máximo). Transações não usam cache: sem rede, falha.
 */
export async function applyHp(id: string, delta: number): Promise<HpChange> {
  const ref = doc(db, "characters", id);
  const work = runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error(`Personagem não existe mais: ${id}`);
    const hp = clampResource((snap.data() as { hp?: { current: number; max: number } }).hp ?? { current: 0, max: 1 });
    const next = adjustResource(hp, delta);
    tx.update(ref, { hp: next });
    return { before: hp.current, after: next.current, max: next.max };
  });
  return withTimeout(work, TIMEOUT_MS);
}
