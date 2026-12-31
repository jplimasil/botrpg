// Copiado de necromancer-interactive-grimoire (src/features/dados/rolar.ts) — não editar; rode npm run sync-kit
import { parse } from "../../lib/rollem/rollem.js";
/**
 * Rola como o bot Rollem no Discord: mesmo motor (V1) e mesma montagem de mensagem
 * (`dice.behavior.base.ts` do projeto dele): `N#`, `group#`/`ore#`, `[rolagens]` no meio da frase e rótulos.
 */
export const MAX_EXPRESSAO = 200;
export const MAX_RESULTADO = 20_000;
/** O texto não é uma rolagem (no Discord o bot fica calado: é só conversa). */
export const NAO_E_ROLAGEM = "Não entendi essa rolagem. Tente algo como 2d6+3 ou 4d6kh3.";
/** Mensagens do próprio motor, em português. */
const ERROS = {
    "Maximum die count is 100.": "O máximo é de 100 dados por rolagem.",
    "Minimum die size is 2.": "O dado precisa ter pelo menos 2 lados.",
    "Explode value must be greater than 1.": "O valor que explode precisa ser maior que 1.",
    "Explode chance must be less than 99.9%": "Esse dado explodiria quase sempre.",
};
class ErroDeDados extends Error {
}
function tentar(texto) {
    let r;
    try {
        r = parse(texto);
    }
    catch (e) {
        const { location, message } = e;
        if (location === "CUSTOM")
            throw new ErroDeDados(ERROS[message] ?? message);
        return null;
    }
    return r.depth > 1 && r.dice > 0 ? r : null;
}
function mensagem(r) {
    const rotulo = r.label ? `'${r.label}', ` : "";
    const dados = r.pretties.split("]").join("] ");
    const total = typeof r.value === "boolean" ? (r.value ? "**Success!**" : "**Failure!**") : `\` ${r.value} \``;
    return `${rotulo}${total} ⟵ ${dados}`;
}
function rolarTexto(texto) {
    const grupo = /^(?:ore|group(?:Value|Count|Size|Height|Width)?)#\s*(.*)$/i.exec(texto);
    if (grupo) {
        const r = tentar(grupo[1]);
        if (!r)
            return null;
        const contagem = new Map();
        for (const v of r.values)
            contagem.set(v, (contagem.get(v) ?? 0) + 1);
        return [mensagem(r), ...[...contagem].sort(([a], [b]) => a - b).map(([v, n]) => `${n}x ${v}`)];
    }
    const varias = /^(?:(\d+)#\s*)?(.*)$/.exec(texto);
    if (!varias)
        return null;
    const vezes = varias[1] ? Number(varias[1]) : 1;
    if (vezes < 1 || vezes > 100) {
        if (!tentar(varias[2]))
            return null;
        throw new ErroDeDados("Dá para repetir de 1 a 100 vezes.");
    }
    const linhas = [];
    for (let i = 0; i < vezes; i++) {
        const r = tentar(varias[2]);
        if (!r)
            return null;
        linhas.push(mensagem(r));
    }
    return linhas;
}
export function rolar(entrada) {
    // O teclado do celular começa com maiúscula: "D20" vale como "d20".
    const texto = entrada.replace(/\s+/g, " ").trim().slice(0, MAX_EXPRESSAO).replace(/^D(?=[\dF])/, "d");
    if (!texto)
        return { erro: "Escreva uma rolagem, como d20+5." };
    try {
        let linhas = rolarTexto(texto);
        if (!linhas)
            linhas = [...texto.matchAll(/\[(.+?)\]/g)].flatMap((m) => rolarTexto(m[1]) ?? []);
        if (!linhas.length)
            return { erro: NAO_E_ROLAGEM };
        if (linhas.join("\n").length > MAX_RESULTADO)
            return { erro: "Rolagem grande demais. Role menos dados de cada vez." };
        return { linhas };
    }
    catch (e) {
        if (e instanceof ErroDeDados)
            return { erro: e.message };
        throw e;
    }
}
/** Quebra uma linha do Rollem em partes para a tela (nada vira HTML). */
export function partesRollem(linha) {
    const partes = [];
    const texto = (t) => {
        if (t)
            partes.push({ tipo: "texto", texto: t.replace(/\\([*_~`|])/g, "$1") });
    };
    let fim = 0;
    for (const m of linha.matchAll(/` (.+?) `|~~(.+?)~~|\*\*(.+?)\*\*/g)) {
        texto(linha.slice(fim, m.index));
        if (m[1] !== undefined)
            partes.push({ tipo: "total", texto: m[1] });
        else if (m[2] !== undefined)
            partes.push({ tipo: "descartado", texto: m[2].replace(/\*\*/g, "") });
        else
            partes.push({ tipo: "extremo", texto: m[3] });
        fim = m.index + m[0].length;
    }
    texto(linha.slice(fim));
    return partes;
}
