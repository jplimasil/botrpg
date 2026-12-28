import { db } from "../firebase.js";
const RETRY_MS = 30_000;
/**
 * Escuta uma coleção do Grimório em tempo real. O Admin SDK não tem cache local: toda versão
 * vem do servidor. Se a escuta cair, tenta de novo.
 */
export function listenCollection(name, read, onList) {
    return listenQuery(name, () => db.collection(name), (d) => read(d.id, d.data()), onList);
}
/** Como `listenCollection`, para qualquer consulta (ex.: um grupo de subcoleções). */
export function listenQuery(name, source, read, onList) {
    let unsubscribe = null;
    let retry = null;
    let stopped = false;
    const start = () => {
        unsubscribe = source().onSnapshot((snap) => {
            onList(snap.docs.map(read));
        }, (err) => {
            console.error(`Avisos: a escuta de ${name} caiu (${err.message}). Tentando de novo em ${RETRY_MS / 1000} s.`);
            unsubscribe = null;
            if (!stopped)
                retry = setTimeout(start, RETRY_MS);
        });
    };
    start();
    return () => {
        stopped = true;
        if (retry)
            clearTimeout(retry);
        unsubscribe?.();
    };
}
