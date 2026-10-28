import type { CharacterData, InventoryItem, MoedaKey } from "../characters/kit/types/character.js";
import { findByName, normalize } from "../scenarios/find.js";

export const COINS: { key: MoedaKey; label: string; aliases: string[] }[] = [
  { key: "ouro", label: "ouro", aliases: ["ouro", "ouros"] },
  { key: "aco", label: "aço", aliases: ["aco", "acos"] },
  { key: "asteri", label: "asteri", aliases: ["asteri", "asteris"] },
];

/** "aço", "Ouro", "asteris"... → chave da moeda; undefined se não for moeda. */
export function parseCoin(word: string): MoedaKey | undefined {
  const w = normalize(word);
  return COINS.find((c) => c.aliases.includes(w))?.key;
}

export const coinLabel = (key: MoedaKey) => COINS.find((c) => c.key === key)!.label;

export type CoinResult =
  | { kind: "ok"; from: CharacterData["moedas"]; to: CharacterData["moedas"]; before: { from: number; to: number } }
  | { kind: "insufficient"; have: number };

/** Tira `amount` de uma moeda de quem paga e põe em quem recebe; nunca deixa saldo negativo. */
export function moveCoins(from: CharacterData, to: CharacterData, coin: MoedaKey, amount: number): CoinResult {
  const have = from.moedas[coin];
  if (have < amount) return { kind: "insufficient", have };
  return {
    kind: "ok",
    from: { ...from.moedas, [coin]: have - amount },
    to: { ...to.moedas, [coin]: to.moedas[coin] + amount },
    before: { from: have, to: to.moedas[coin] },
  };
}

export type ItemResult =
  | { kind: "ok"; item: InventoryItem; quantity: number; from: InventoryItem[]; to: InventoryItem[]; stacked: boolean }
  | { kind: "notFound"; suggestions: string[] }
  | { kind: "ambiguous"; names: string[] }
  | { kind: "notEnough"; item: InventoryItem; have: number }
  | { kind: "full"; capacity: number };

const qty = (i: InventoryItem) => Math.max(1, Math.round(i.quantity ?? 1));

/** O mesmo item na mochila de quem recebe: mesmo nome, descrição e tipo (aí soma a quantidade). */
const sameItem = (a: InventoryItem, b: InventoryItem) =>
  normalize(a.name) === normalize(b.name) && (a.description ?? "") === (b.description ?? "") && (a.type ?? "") === (b.type ?? "");

/**
 * Passa `quantity` unidades de um item da mochila de quem dá para a de quem recebe.
 * Junta com um item igual que já esteja lá; senão ocupa um espaço novo, respeitando a capacidade.
 */
export function moveItem(from: CharacterData, to: CharacterData, query: string, quantity: number, newId: () => string): ItemResult {
  const found = findByName(from.backpack, query);
  if (found.kind === "ambiguous") return { kind: "ambiguous", names: found.items.map((i) => i.name) };
  if (found.kind !== "found") return { kind: "notFound", suggestions: found.kind === "notFound" ? found.suggestions.map((i) => i.name) : [] };

  const item = found.item;
  const have = qty(item);
  if (quantity > have) return { kind: "notEnough", item, have };

  const fromBackpack =
    quantity === have ? from.backpack.filter((i) => i !== item) : from.backpack.map((i) => (i === item ? { ...i, quantity: have - quantity } : i));

  const stack = to.backpack.find((i) => sameItem(i, item));
  if (stack) {
    const toBackpack = to.backpack.map((i) => (i === stack ? { ...i, quantity: qty(i) + quantity } : i));
    return { kind: "ok", item, quantity, from: fromBackpack, to: toBackpack, stacked: true };
  }
  const capacity = to.capacidadeMochila ?? 12;
  if (to.backpack.length >= capacity) return { kind: "full", capacity };
  const given: InventoryItem = { ...item, id: newId(), quantity };
  return { kind: "ok", item, quantity, from: fromBackpack, to: [...to.backpack, given], stacked: false };
}
