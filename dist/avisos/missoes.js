import { escapeMarkdown } from "discord.js";
import { num, safe } from "../characters/embeds/format.js";
import { clip } from "../util/text.js";
/** Limite de texto de uma mensagem do Discord. */
const MAX_CONTENT = 2000;
/** A história inteira fica no site; no cartaz vai só o começo. */
const MAX_DESCRICAO = 600;
/** Barra lateral do cartaz: do bronze ao vermelho-sangue, conforme a dificuldade. */
const CORES = [0x8c6d3f, 0xc9a24d, 0xc7782e, 0xa83a24, 0x7a0f16];
const IMAGEM = /^data:image\/(webp|jpeg);base64,([A-Za-z0-9+/=]+)$/;
const grau = (n) => Math.min(5, Math.max(1, Math.round(n) || 1));
/** O cartaz de uma missão: um cartão com os dados em campos e a imagem grande embaixo. */
function cartaz(m, arquivo) {
    const dificuldade = grau(m.dificuldade);
    const campo = (name, value, inline = true) => (value ? [{ name, value, inline }] : []);
    const descricao = escapeMarkdown(clip(m.descricao.trim().replace(/\n{3,}/g, "\n\n"), MAX_DESCRICAO), { maskedLink: true });
    return {
        title: safe(m.titulo) || "Missão sem nome",
        color: CORES[dificuldade - 1],
        ...(descricao ? { description: descricao } : {}),
        fields: [
            ...campo("Dificuldade", `${"☠️".repeat(dificuldade)} (${dificuldade} de 5)`),
            ...campo("Nível recomendado", m.nivel === null ? "Qualquer" : num(m.nivel)),
            ...campo("💰 Recompensa", safe(m.recompensa, 300), false),
            ...campo("Quem pediu", safe(m.contratante)),
            ...campo("Local", safe(m.local)),
        ],
        ...(arquivo ? { image: { url: `attachment://${arquivo}` } } : {}),
        footer: { text: "Aceite no Grimório, na aba Missões" },
    };
}
/** Uma mensagem por missão, cada uma com o seu cartaz; o anúncio vai em cima da primeira. */
export function mensagensMissoes(lista) {
    const anuncio = lista.length === 1
        ? "📜 **Uma nova missão foi encontrada no mural da taberna!**"
        : `📜 **${lista.length} novas missões foram encontradas no mural da taberna!**`;
    return lista.map((m, i) => {
        const match = m.imagem ? IMAGEM.exec(m.imagem) : null;
        const name = match ? `missao.${match[1] === "jpeg" ? "jpg" : "webp"}` : null;
        return {
            content: i === 0 ? anuncio : "",
            embeds: [cartaz(m, name)],
            files: match && name ? [{ attachment: Buffer.from(match[2], "base64"), name }] : [],
        };
    });
}
/** "⚔️ Akira aceitou a missão O Ladrão de Velmor", uma linha por aceite. */
export function mensagemAceites(lista, titulos) {
    return lista.map((a) => `⚔️ **${safe(a.nome)}** aceitou a missão **${safe(titulos.get(a.missaoId) ?? "uma missão")}**`);
}
/**
 * Anuncia no Discord as missões novas do mural e quem as aceitou. Missões criadas em sequência (dentro de
 * `esperaMs`) saem juntas, uma mensagem com cartaz para cada. Depois de enviar, marca no Grimório (`anunciada` / `anunciado`): assim, com o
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
        const mensagens = mensagensMissoes(novas);
        const prontas = [];
        // Em ordem; se uma falhar, as que já saíram ficam marcadas e as outras tentam de novo depois.
        for (const [i, m] of novas.entries()) {
            try {
                await deps.send(mensagens[i]);
            }
            catch (e) {
                console.error("Avisos: falha ao anunciar missões:", e);
                break;
            }
            enviadas.add(m.id);
            prontas.push(m.id);
        }
        if (!prontas.length)
            return;
        await deps.marcarMissoes(prontas).catch((e) => console.error("Avisos: falha ao marcar missões:", e));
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
            await deps.send({ content: clip(mensagemAceites(novos, titulos).join("\n"), MAX_CONTENT), embeds: [], files: [] });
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
