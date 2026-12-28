import { bar, num, safe } from "../characters/embeds/format.js";
const COLORS = { dano: 0xb33a3a, cura: 0x3fa35b };
/** Cartão do resultado de !dano / !cura: o que mudou de fato, a barra nova e quem aplicou. */
export function hpCard({ kind, name, change, amount, line, author, thumbnail }) {
    const who = safe(name);
    const applied = Math.abs(change.after - change.before);
    const lines = [`❤️ ${bar({ current: change.after, max: change.max })} (era ${num(change.before)})`];
    if (line)
        lines.push(line);
    if (kind === "dano") {
        if (change.after === 0)
            lines.push(`☠️ **${who} caiu!**`);
        if (amount > applied)
            lines.push(`(o golpe foi de ${num(amount)})`);
    }
    else if (amount > applied) {
        lines.push(`✨ Vida cheia! (a cura foi de ${num(amount)})`);
    }
    const card = {
        title: kind === "dano" ? `💥 ${who} sofreu ${num(applied)} de dano` : `💚 ${who} recuperou ${num(applied)} de vida`,
        color: COLORS[kind],
        description: lines.join("\n"),
    };
    if (thumbnail)
        card.thumbnail = { url: thumbnail };
    card.footer = { text: `Aplicado por ${author} · Grimório Arcano` };
    return card;
}
