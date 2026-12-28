import { num, safe } from "../characters/embeds/format.js";
/** Vida restante só para personagem de jogador: a dos NPCs é segredo do Mestre. */
function hpTail(c) {
    return c.ownerId ? ` (${num(c.hp.current)}/${num(c.hp.max)} ❤️)` : "";
}
function line(c) {
    const p = c.painel;
    if (!p || p.recurso !== "hp" || !p.valor)
        return null;
    const name = `**${safe(c.name)}**`;
    const amount = `**${num(Math.abs(p.valor))}**`;
    if (p.tipo === "desfazer") {
        return p.valor > 0 ? `↩️ O dano em ${name} foi desfeito${hpTail(c)}` : `↩️ A cura em ${name} foi desfeita${hpTail(c)}`;
    }
    return p.valor < 0 ? `⚔️ ${name} tomou ${amount} de dano${hpTail(c)}` : `✨ ${name} recebeu ${amount} de cura${hpTail(c)}`;
}
/**
 * Avisa na hora o dano e a cura de Vida aplicados pelo Painel do Mestre. O site deixa em cada ficha
 * atingida a marca `painel` (mesmo `id` em todo o golpe); cada `id` novo vira uma mensagem só.
 */
export function createPainelAnnouncer(send) {
    let seen = null;
    return {
        update(list) {
            if (!seen) {
                // Ao ligar não há "antes": golpes antigos não são anunciados.
                seen = new Map(list.map((c) => [c.id, c.painel?.id]));
                return;
            }
            const groups = new Map();
            for (const c of list) {
                const known = seen.has(c.id);
                const last = seen.get(c.id);
                seen.set(c.id, c.painel?.id);
                // Personagem novo vira base, sem aviso.
                if (!known || !c.painel || c.painel.id === last)
                    continue;
                const text = line(c);
                if (!text)
                    continue;
                groups.set(c.painel.id, [...(groups.get(c.painel.id) ?? []), text]);
            }
            for (const lines of groups.values())
                send(lines);
        },
    };
}
