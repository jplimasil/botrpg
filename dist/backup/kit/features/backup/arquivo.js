/** O arquivo da cópia de segurança, igual no site e no bot (este arquivo vai para lá pelo npm run sync-kit). */
export const FORMATO = "altair-backup";
export const VERSAO = 1;
/**
 * O que entra na cópia. Ficam de fora, de propósito: membros (têm e-mail), convites e preferências, porque o arquivo
 * vai para um canal do Discord; e as rolagens, que só crescem.
 */
export const COLECOES = ["characters", "characterStatus", "fundos", "dadosSalvos", "compendio", "missoes", "loja", "lojaHistorico", "trocas", "scenarios"];
/** Coleções dentro de cada documento. */
export const SUBCOLECOES = { missoes: "aceites", scenarios: "elements" };
const temData = (v) => typeof v.toDate === "function";
/** Deixa o valor pronto para JSON, com as chaves em ordem (assim cópias iguais dão textos iguais). */
export function paraArquivo(v) {
    if (Array.isArray(v))
        return v.map(paraArquivo);
    if (typeof v !== "object" || v === null)
        return v;
    if (temData(v))
        return { __data: v.toDate().toISOString() };
    const o = v;
    return Object.fromEntries(Object.keys(o)
        .sort()
        .map((k) => [k, paraArquivo(o[k])]));
}
export function montarCopia(docs, agora) {
    const emOrdem = [...docs].sort(([a], [b]) => (a < b ? -1 : 1));
    return {
        formato: FORMATO,
        versao: VERSAO,
        criadoEm: agora.toISOString(),
        docs: Object.fromEntries(emOrdem.map(([caminho, d]) => [caminho, paraArquivo(d)])),
    };
}
/** Quantos documentos há numa coleção (sem contar as subcoleções). */
export function contar(copia, colecao) {
    return Object.keys(copia.docs).filter((c) => c.startsWith(`${colecao}/`) && c.split("/").length === 2).length;
}
/** "altair-2026-12-31-0214", no horário de Brasília. */
export function nomeArquivo(agora) {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    })
        .formatToParts(agora)
        .map((x) => [x.type, x.value]));
    return `altair-${p.year}-${p.month}-${p.day}-${p.hour}${p.minute}`;
}
