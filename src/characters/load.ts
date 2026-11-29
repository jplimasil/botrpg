import { db } from "../firebase.js";
import { normalizeCharacter, normalizeStatus } from "./kit/lib/normalizeCharacter.js";
import type { CharacterData, CharacterStatus } from "./kit/types/character.js";
import { withTimeout } from "../util/withTimeout.js";

// O Admin SDK sempre lê do servidor: sem rede, a leitura falha (nunca vira "nenhum personagem").
const TIMEOUT_MS = 10_000;

/** Todas as fichas, interpretadas pelas mesmas regras do Grimório. */
export async function listCharacters(): Promise<CharacterData[]> {
  const snap = await withTimeout(db.collection("characters").get(), TIMEOUT_MS);
  return snap.docs.map((d) => normalizeCharacter({ ...d.data(), id: d.id }));
}

/** Atributos do personagem, ou null se ele ainda não tem status salvos. */
export async function loadStatus(id: string): Promise<CharacterStatus | null> {
  const snap = await withTimeout(db.doc(`characterStatus/${id}`).get(), TIMEOUT_MS);
  return snap.exists ? normalizeStatus(snap.data()) : null;
}
