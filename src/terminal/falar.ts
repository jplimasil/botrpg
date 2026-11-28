import { createInterface } from "node:readline";
import { clip } from "../util/text.js";

/** Limite de texto de uma mensagem do Discord. */
const MAX_CONTENT = 2000;

export interface TerminalDeps {
  input: NodeJS.ReadableStream;
  /** Envia o texto para o canal. */
  send: (content: string) => Promise<unknown>;
  log?: (message: string) => void;
}

/** Cada linha digitada no terminal vira uma mensagem no canal; devolve a função que desliga. */
export function startTerminal({ input, send, log = console.error }: TerminalDeps): () => void {
  const rl = createInterface({ input, terminal: false });
  rl.on("line", (raw) => {
    const text = raw.trim();
    if (!text) return;
    send(clip(text, MAX_CONTENT)).catch((err: unknown) => {
      log(`Terminal: não consegui enviar a mensagem: ${(err as Error)?.message ?? err}`);
    });
  });
  return () => rl.close();
}
