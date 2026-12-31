import { listenCollection } from "../avisos/listen.js";
import type { Backup } from "./backup.js";

/** Sem mudança nas fichas por este tempo, o jogo acabou. */
const FIM_DO_JOGO_MS = 60 * 60_000;

/** Chama `fazer` ao ligar (o que mudou com o bot desligado) e depois que as fichas ficam quietas. */
export function createFimDeJogo(fazer: () => void, quietoMs = FIM_DO_JOGO_MS) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return {
    mudou() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        fazer();
      }, quietoMs);
    },
    parar() {
      if (timer) clearTimeout(timer);
    },
  };
}

export function startBackup(backup: Backup): () => void {
  const fazer = () =>
    void backup.fazer().then(
      (r) => console.log(r === "enviado" ? "Cópia de segurança enviada." : "Cópia de segurança: nada mudou desde a última."),
      (e: unknown) => console.error("Falha na cópia de segurança:", (e as Error).message),
    );
  fazer();
  const fim = createFimDeJogo(fazer);
  const stops = ["characters", "characterStatus"].map((nome) => {
    let primeira = true;
    return listenCollection(nome, (id) => id, () => {
      // A primeira lista é só o estado de agora.
      if (primeira) primeira = false;
      else fim.mudou();
    });
  });
  console.log("Cópias de segurança ligadas: saem 1 hora depois da última mudança nas fichas, ou com !backup.");
  return () => {
    fim.parar();
    for (const stop of stops) stop();
  };
}
