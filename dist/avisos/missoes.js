import { safe } from "../characters/embeds/format.js";
import { clip } from "../util/text.js";
/** Limite de texto e de anexos de uma mensagem do Discord. */
const MAX_CONTENT = 2000;
const MAX_FILES = 10;
const IMAGEM = /^data:image\/(webp|jpeg);base64,([A-Za-z0-9+/=]+)$/;
const caveiras = (n) => "☠".repeat(Math.min(5, Math.max(1, Math.round(n))));
function linhaMissao(m) {
    const partes = [caveiras(m.dificuldade)];
    if (m.nivel !== null)
        partes.push(`nível ${m.nivel}`);
    if (m.recompensa)
        partes.push(`Recompensa: ${safe(m.recompensa)}`);
    if (m.contratante)
        partes.push(`Quem pediu: ${safe(m.contratante)}`);
    if (m.local)
        partes.push(`Local: ${safe(m.local)}`);
    return `• **${safe(m.titulo)}** — ${partes.join(" · ")}`;
}
/** "Novas missões foram encontradas", uma linha por missão, com as imagens anexadas. */
export function mensagemMissoes(lista) {
    const titulo = lista.length === 1
        ? "📜 **Uma nova missão foi encontrada no mural da taberna!**"
        : "📜 **Novas missões foram encontradas no mural da taberna!**";
    const files = [];
    for (const m of lista) {
        const match = m.imagem ? IMAGEM.exec(m.imagem) : null;
        if (!match || files.length >= MAX_FILES)
            continue;
        files.push({ attachment: Buffer.from(match[2], "base64"), name: `missao-${files.length + 1}.${match[1] === "jpeg" ? "jpg" : "webp"}` });
    }
    return { content: clip([titulo, ...lista.map(linhaMissao)].join("\n"), MAX_CONTENT), files };
}
/** "⚔️ Akira aceitou a missão O Ladrão de Velmor", uma linha por aceite. */
export function mensagemAceites(lista, titulos) {
    return lista.map((a) => `⚔️ **${safe(a.nome)}** aceitou a missão **${safe(titulos.get(a.missaoId) ?? "uma missão")}**`);
}
/**
 * Anuncia no Discord as missões novas do mural e quem as aceitou. Missões criadas em sequência (dentro de
 * `esperaMs`) saem numa mensagem só. Depois de enviar, marca no Grimório (`anunciada` / `anunciado`): assim, com o
 * bot desligado, o que ficou para trás sai quando ele ligar, e nada é anunciado duas vezes.
 */
export function createMissoesAnnouncer(deps) {
    const espera = deps.esperaMs ?? 20_000;
    let atuais = [];
    let aceitesAtuais = [];
    // Já enviados, esperando a marca chegar pela escuta (para não repetir).
    const enviadas = new Set();
    const aceitesEnviados = new Set();
    let timerMissoes = null;
    let timerAceites = null;
    const chave = (a) => `${a.missaoId}/${a.characterId}`;
    const flushMissoes = async () => {
        timerMissoes = null;
        const novas = atuais.filter((m) => !m.anunciada && !enviadas.has(m.id));
        if (!novas.length)
            return;
        try {
            await deps.send(mensagemMissoes(novas));
        }
        catch (e) {
            console.error("Avisos: falha ao anunciar missões:", e);
            return;
        }
        for (const m of novas)
            enviadas.add(m.id);
        await deps.marcarMissoes(novas.map((m) => m.id)).catch((e) => console.error("Avisos: falha ao marcar missões:", e));
    };
    const flushAceites = async () => {
        timerAceites = null;
        // Só depois que a missão foi anunciada (senão "aceitou" chegaria antes de "nova missão").
        const anunciadas = new Set(atuais.filter((m) => m.anunciada || enviadas.has(m.id)).map((m) => m.id));
        const novos = aceitesAtuais.filter((a) => !a.anunciado && !aceitesEnviados.has(chave(a)) && anunciadas.has(a.missaoId));
        if (!novos.length)
            return;
        const titulos = new Map(atuais.map((m) => [m.id, m.titulo]));
        try {
            await deps.send({ content: clip(mensagemAceites(novos, titulos).join("\n"), MAX_CONTENT), files: [] });
        }
        catch (e) {
            console.error("Avisos: falha ao anunciar aceites:", e);
            return;
        }
        for (const a of novos)
            aceitesEnviados.add(chave(a));
        await deps
            .marcarAceites(novos.map(({ missaoId, characterId }) => ({ missaoId, characterId })))
            .catch((e) => console.error("Avisos: falha ao marcar aceites:", e));
    };
    return {
        missoes(lista) {
            atuais = lista;
            for (const m of lista)
                if (m.anunciada)
                    enviadas.delete(m.id);
            if (!timerMissoes && lista.some((m) => !m.anunciada && !enviadas.has(m.id))) {
                timerMissoes = setTimeout(() => void flushMissoes(), espera);
            }
        },
        aceites(lista) {
            aceitesAtuais = lista;
            for (const a of lista)
                if (a.anunciado)
                    aceitesEnviados.delete(chave(a));
            if (!timerAceites && lista.some((a) => !a.anunciado && !aceitesEnviados.has(chave(a)))) {
                timerAceites = setTimeout(() => void flushAceites(), 2_000);
            }
        },
    };
}
