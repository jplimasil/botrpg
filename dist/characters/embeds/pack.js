import { clip, joinLines } from "../../util/text.js";
import { COLOR } from "./format.js";
/** Limites do Discord para cartões (embeds). */
const LIMIT = { fieldValue: 1024, fieldName: 256, fields: 25, total: 6000, description: 4096, perMessage: 10 };
/** Caracteres que o Discord conta no limite total de um cartão. */
export function embedSize(e) {
    return ((e.title?.length ?? 0) +
        (e.description?.length ?? 0) +
        (e.footer?.text.length ?? 0) +
        (e.fields ?? []).reduce((n, f) => n + f.name.length + f.value.length, 0));
}
function toFields(sections) {
    return sections.flatMap((s) => joinLines(s.lines, LIMIT.fieldValue).map((value, i) => ({
        name: clip(i === 0 ? s.name : `${s.name} (cont.)`, LIMIT.fieldName),
        value,
        ...(s.inline ? { inline: true } : {}),
    })));
}
/** Monta os cartões respeitando os limites do Discord: nada é cortado, o excesso vira "(cont.)". */
export function packCards(header, sections) {
    const cards = [];
    const open = (description) => {
        const card = { title: cards.length === 0 ? header.title : `${header.title} (cont.)`, color: COLOR };
        if (description)
            card.description = description;
        if (header.footer)
            card.footer = { text: header.footer };
        if (cards.length === 0 && header.thumbnail)
            card.thumbnail = { url: header.thumbnail };
        cards.push(card);
        return card;
    };
    const descriptions = joinLines(header.descriptionLines ?? [], LIMIT.description);
    let card = open(descriptions[0]);
    for (const d of descriptions.slice(1))
        card = open(d);
    for (const field of toFields(sections)) {
        const fields = card.fields ?? [];
        const full = fields.length >= LIMIT.fields || embedSize(card) + field.name.length + field.value.length > LIMIT.total;
        if (full)
            card = open();
        card.fields = [...(card.fields ?? []), field];
    }
    return cards;
}
/** Divide os cartões em mensagens: até 10 por mensagem e no máximo 6000 caracteres somando todos eles. */
export function chunkMessages(embeds, per = LIMIT.perMessage) {
    const out = [];
    let current = [];
    let size = 0;
    for (const e of embeds) {
        const n = embedSize(e);
        if (current.length > 0 && (current.length >= per || size + n > LIMIT.total)) {
            out.push(current);
            current = [];
            size = 0;
        }
        current.push(e);
        size += n;
    }
    if (current.length > 0)
        out.push(current);
    return out;
}
