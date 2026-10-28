import { collection, onSnapshot, type DocumentData } from "firebase/firestore";
import { db } from "../firebase.js";

const RETRY_MS = 30_000;

/**
 * Escuta uma coleção do Grimório em tempo real. Só repassa versões confirmadas pelo servidor
 * (sem rede, o cache vazio pareceria "nenhum documento"). Se a escuta cair, tenta de novo.
 */
export function listenCollection<T>(
  name: string,
  read: (id: string, data: DocumentData) => T,
  onList: (list: T[]) => void,
): () => void {
  let unsubscribe: (() => void) | null = null;
  let retry: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;

  const start = () => {
    unsubscribe = onSnapshot(
      collection(db, name),
      (snap) => {
        if (snap.metadata.fromCache) return;
        onList(snap.docs.map((d) => read(d.id, d.data())));
      },
      (err) => {
        console.error(`Avisos: a escuta de ${name} caiu (${err.message}). Tentando de novo em ${RETRY_MS / 1000} s.`);
        unsubscribe = null;
        if (!stopped) retry = setTimeout(start, RETRY_MS);
      },
    );
  };
  start();

  return () => {
    stopped = true;
    if (retry) clearTimeout(retry);
    unsubscribe?.();
  };
}
