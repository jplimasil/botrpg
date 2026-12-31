import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { plural } from "../characters/embeds/format.js";
import { contar, montarCopia, nomeArquivo } from "./kit/features/backup/arquivo.js";
/** Limite de anexo do Discord sem impulsos no servidor (10 MB), com folga. */
const MAX_BYTES = 9.5 * 1024 * 1024;
function resumo(copia) {
    const partes = [
        plural(contar(copia, "characters"), "ficha", "fichas"),
        plural(contar(copia, "compendio"), "raça ou classe", "raças e classes"),
        plural(contar(copia, "missoes"), "missão", "missões"),
        plural(contar(copia, "scenarios"), "cenário", "cenários"),
    ];
    return partes.join(" · ");
}
export function createBackup(deps) {
    let fila = Promise.resolve();
    const executar = async () => {
        const agora = deps.agora?.() ?? new Date();
        const copia = montarCopia(await deps.ler(), agora);
        if (!contar(copia, "characters"))
            throw new Error("não veio nenhuma ficha do banco; a cópia não foi feita");
        const hash = createHash("sha256").update(JSON.stringify(copia.docs)).digest("hex");
        if ((await deps.marca.ler()) === hash)
            return "igual";
        const attachment = gzipSync(JSON.stringify(copia));
        if (attachment.length > MAX_BYTES)
            throw new Error("a cópia passou do tamanho que o Discord aceita; baixe pelo site");
        const data = agora.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
        await deps.enviar({
            content: `💾 **Cópia de segurança** · ${data}\n${resumo(copia)}\n-# Para restaurar uma ficha: baixe o arquivo e abra no site, em Mestre do Universo → Cópia de segurança.`,
            files: [{ attachment, name: `${nomeArquivo(agora)}.json.gz` }],
        });
        // A cópia já saiu: se a marca falhar, no máximo sai uma repetida.
        await deps.marca.gravar(hash).catch((e) => console.error("Backup: falha ao guardar a marca:", e));
        return "enviado";
    };
    return {
        fazer() {
            // Uma por vez: o automático e o !backup podem cair juntos.
            const vez = fila.then(executar);
            fila = vez.catch(() => undefined);
            return vez;
        },
    };
}
