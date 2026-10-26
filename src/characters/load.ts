import { collection, doc, getDocFromServer, getDocsFromServer } from "firebase/firestore";
import { db } from "../firebase.js";
import { normalizeCharacter, normalizeStatus } from "./kit/lib/normalizeCharacter.js";
import type { CharacterData, CharacterStatus } from "./kit/types/character.js";
import { withTimeout } from "../util/withTimeout.js";

// Sempre do servidor: sem rede, o cache local vazio viraria "nenhum personagem" em vez de erro.
const TIMEOUT_MS = 10_000;

/** Todas as fichas, interpretadas pelas mesmas regras do Grimório. */
export async function listCharacters(): Promise<CharacterData[]> {
  const snap = await withTimeout(getDocsFromServer(collection(db, "characters")), TIMEOUT_MS);
  return snap.docs.map((d) => normalizeCharacter({ ...d.data(), id: d.id }));
}

/** Atributos do personagem, ou null se ele ainda não tem status salvos. */
export async function loadStatus(id: string): Promise<CharacterStatus | null> {
  const snap = await withTimeout(getDocFromServer(doc(db, "characterStatus", id)), TIMEOUT_MS);
  return snap.exists() ? normalizeStatus(snap.data()) : null;
}
