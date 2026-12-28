import { escapeMarkdown } from "discord.js";
import { clip } from "../../util/text.js";
/** Dourado do Grimório na barra lateral dos cartões. */
export const COLOR = 0xc9a24d;
export const MAX_LINE = 200;
export const MAX_DESCRIPTION = 150;
export const RESOURCES = [
    { key: "hp", label: "❤️ Vida" },
    { key: "mp", label: "💧 Mana" },
    { key: "energia", label: "⚡ Energia" },
    { key: "cosmos", label: "🌌 Cosmos" },
    { key: "popularidade", label: "⭐ Popularidade" },
];
const numberFormat = new Intl.NumberFormat("pt-BR");
export function num(n) {
    return numberFormat.format(n);
}
/** `▰▰▰▰▰▰▰▰▱▱ 80/100`: 10 segmentos proporcionais ao atual. */
export function bar({ current, max }) {
    const filled = max > 0 ? Math.min(10, Math.max(0, Math.round((current / max) * 10))) : 0;
    return `${"▰".repeat(filled)}${"▱".repeat(10 - filled)} ${num(current)}/${num(max)}`;
}
/**
 * Valor vindo do Firestore como texto: sem espaços nas pontas, cortado e sem markdown ativo.
 * Aceita qualquer tipo, porque fichas antigas guardam números onde o tipo diz texto (ex.: dano 15000).
 */
export function safe(value, max = MAX_LINE) {
    const text = typeof value === "number" ? num(value) : typeof value === "string" ? value : value == null ? "" : String(value);
    // Quebras de linha viram espaço: cada item ocupa uma linha só nas listas dos cartões.
    return escapeMarkdown(clip(text.replace(/\s+/g, " ").trim(), max), { maskedLink: true });
}
export function plural(n, one, many) {
    return `${num(n)} ${n === 1 ? one : many}`;
}
const COMMANDS = ["personagem", "status", "inventario", "magias", "meusbuffs"];
/** Rodapé com os outros comandos do mesmo personagem (o rodapé não interpreta markdown). */
export function footer(name, current) {
    return ["Grimório Arcano", ...COMMANDS.filter((c) => c !== current).map((c) => `!${c} ${name}`)].join(" · ");
}
export function coins(c) {
    return `${num(c.moedas.ouro)} ouro · ${num(c.moedas.aco)} aço · ${num(c.moedas.asteri)} asteri`;
}
export function resourceSections(c) {
    return RESOURCES.map(({ key, label }) => ({ name: label, lines: [bar(c[key])], inline: true }));
}
