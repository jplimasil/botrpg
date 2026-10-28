import { doc, runTransaction, type Transaction } from "firebase/firestore";
import { newId } from "../characters/kit/lib/defaults.js";
import { normalizeCharacter } from "../characters/kit/lib/normalizeCharacter.js";
import type { MoedaKey } from "../characters/kit/types/character.js";
import { db } from "../firebase.js";
import { withTimeout } from "../util/withTimeout.js";
import { moveCoins, moveItem, type CoinResult, type ItemResult } from "./move.js";

const TIMEOUT_MS = 10_000;

/** As duas fichas lidas dentro da transação (os valores conferidos são os do servidor naquele instante). */
async function readBoth(tx: Transaction, fromId: string, toId: string) {
  const refs = [doc(db, "characters", fromId), doc(db, "characters", toId)] as const;
  const [a, b] = await Promise.all(refs.map((r) => tx.get(r)));
  if (!a.exists() || !b.exists()) throw new Error(`Personagem não existe mais: ${!a.exists() ? fromId : toId}`);
  const from = normalizeCharacter({ ...a.data(), id: fromId });
  const to = normalizeCharacter({ ...b.data(), id: toId });
  return { refs, from, to };
}

/**
 * Paga numa transação: confere o saldo e grava as duas fichas juntas (ou nenhuma).
 * Grava só o campo `moedas`, que o site junta sozinho com a ficha aberta.
 */
export function transferCoins(fromId: string, toId: string, coin: MoedaKey, amount: number): Promise<CoinResult> {
  const work = runTransaction(db, async (tx) => {
    const { refs, from, to } = await readBoth(tx, fromId, toId);
    const result = moveCoins(from, to, coin, amount);
    if (result.kind === "ok") {
      tx.update(refs[0], { moedas: result.from });
      tx.update(refs[1], { moedas: result.to });
    }
    return result;
  });
  return withTimeout(work, TIMEOUT_MS);
}

/** Passa um item de mochila para mochila numa transação; grava só o campo `backpack` das duas fichas. */
export function transferItem(fromId: string, toId: string, query: string, quantity: number): Promise<ItemResult> {
  const work = runTransaction(db, async (tx) => {
    const { refs, from, to } = await readBoth(tx, fromId, toId);
    const result = moveItem(from, to, query, quantity, () => newId("item"));
    if (result.kind === "ok") {
      tx.update(refs[0], { backpack: result.from });
      tx.update(refs[1], { backpack: result.to });
    }
    return result;
  });
  return withTimeout(work, TIMEOUT_MS);
}
