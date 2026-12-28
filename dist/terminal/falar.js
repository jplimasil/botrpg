import { createInterface } from "node:readline";
import { clip } from "../util/text.js";
/** Limite de texto de uma mensagem do Discord. */
const MAX_CONTENT = 2000;
/** Cada linha digitada no terminal vira uma mensagem no canal; devolve a função que desliga. */
export function startTerminal({ input, send, log = console.error }) {
    const rl = createInterface({ input, terminal: false });
    rl.on("line", (raw) => {
        const text = raw.trim();
        if (!text)
            return;
        send(clip(text, MAX_CONTENT)).catch((err) => {
            log(`Terminal: não consegui enviar a mensagem: ${err?.message ?? err}`);
        });
    });
    return () => rl.close();
}
