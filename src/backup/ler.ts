import { db } from "../firebase.js";
import { COLECOES, SUBCOLECOES, type Dados } from "./kit/features/backup/arquivo.js";

/** Tudo o que entra na cópia, pelo caminho no banco. */
export async function lerBanco(): Promise<Map<string, Dados>> {
  const docs = new Map<string, Dados>();
  await Promise.all(
    COLECOES.map(async (nome) => {
      const snap = await db.collection(nome).get();
      const sub = SUBCOLECOES[nome];
      await Promise.all(
        snap.docs.map(async (d) => {
          docs.set(d.ref.path, d.data());
          if (!sub) return;
          for (const f of (await d.ref.collection(sub).get()).docs) docs.set(f.ref.path, f.data());
        }),
      );
    }),
  );
  return docs;
}
