import { FieldValue } from "firebase-admin/firestore";
import { normalizeCharacter } from "../characters/kit/lib/normalizeCharacter.js";
import { db } from "../firebase.js";
import { withTimeout } from "../util/withTimeout.js";
import type { RolagemNova } from "./discord.js";

const TIMEOUT_MS = 10_000;

/** Nome atual do personagem, ou null se a ficha não existe mais. */
export async function nomeDoPersonagem(id: string): Promise<string | null> {
  const snap = await withTimeout(db.doc(`characters/${id}`).get(), TIMEOUT_MS);
  return snap.exists ? normalizeCharacter({ ...snap.data(), id }).name : null;
}

/** Guarda a rolagem na mesa do site. `origem` diz ao próprio bot que ela já foi respondida no Discord. */
export async function gravarRolagem(r: RolagemNova): Promise<void> {
  await withTimeout(db.collection("rolagens").add({ ...r, origem: "discord", criadoEm: FieldValue.serverTimestamp() }), TIMEOUT_MS);
}
