
/** Espera depois da última mudança numa ficha: o site salva a cada ~2 s e uma edição pode chegar em várias gravações. */
export const QUIET_MS = 5000;

export interface Watcher<T extends { id: string }> {
  /** Todos os documentos como estão agora no Grimório (a primeira chamada só guarda a foto inicial). */
  update(list: T[]): void;
  /** Cancela os avisos pendentes. */
  stop(): void;
}

/**
 * Compara cada ficha com a última versão já anunciada, só depois que ela fica `quietMs` sem mudar:
 * digitar "62" no nível não avisa "6", e cliques seguidos na vida viram um aviso só.
 */
export function createWatcher<T extends { id: string }>(
  diff: (before: T, after: T) => string[],
  send: (lines: string[]) => void,
  quietMs: number = QUIET_MS,
): Watcher<T> {
  let announced: Map<string, T> | null = null;
  const latest = new Map<string, T>();
  /** Conteúdo da última versão vista de cada ficha: o Firestore reenvia a lista inteira a cada mudança. */
  const seen = new Map<string, string>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();

  const settle = (id: string) => {
    timers.delete(id);
    const before = announced?.get(id);
    const after = latest.get(id);
    if (!announced || !before || !after) return;
    announced.set(id, after);
    const lines = diff(before, after);
    if (lines.length > 0) send(lines);
  };

  return {
    update(list) {
      if (!announced) {
        // Ao ligar não há "antes": nada é anunciado (nem o que mudou com o bot desligado).
        announced = new Map(list.map((c) => [c.id, c]));
        for (const c of list) seen.set(c.id, JSON.stringify(c));
        return;
      }
      const ids = new Set(list.map((c) => c.id));
      for (const id of [...announced.keys()]) {
        if (ids.has(id)) continue;
        announced.delete(id);
        latest.delete(id);
        seen.delete(id);
        clearTimeout(timers.get(id));
        timers.delete(id);
      }
      for (const c of list) {
        const json = JSON.stringify(c);
        if (seen.get(c.id) === json) continue;
        seen.set(c.id, json);
        // Personagem novo vira base, sem aviso.
        if (!announced.has(c.id)) {
          announced.set(c.id, c);
          continue;
        }
        latest.set(c.id, c);
        clearTimeout(timers.get(c.id));
        timers.set(c.id, setTimeout(() => settle(c.id), quietMs));
      }
    },
    stop() {
      for (const t of timers.values()) clearTimeout(t);
      timers.clear();
    },
  };
}
