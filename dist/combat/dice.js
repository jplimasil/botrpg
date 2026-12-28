import { num } from "../characters/embeds/format.js";
const LIMITS = { dice: 100, faces: 1_000_000, number: 1_000_000_000, terms: 20, shownDice: 20 };
const TERM = String.raw `(?:\d*d\d+|\d+)`;
const WHOLE = new RegExp(`^[+-]?${TERM}(?:[+-]${TERM})*$`);
const EACH = new RegExp(`([+-]?)(${TERM})`, "g");
/** Rola uma expressão como "2d6+3", "d20" ou "1d8+1d6-2" (o `random` é injetável para testes). */
export function rollExpression(input, random = Math.random) {
    const expr = input.replace(/\s+/g, "").toLowerCase();
    if (!WHOLE.test(expr))
        return { kind: "invalid" };
    const parsed = [...expr.matchAll(EACH)].map(([, sign, body]) => {
        const [count, faces] = body.includes("d") ? body.split("d").map((n, i) => (n === "" && i === 0 ? 1 : Number(n))) : [null, Number(body)];
        return { sign: sign === "-" ? -1 : 1, count, faces };
    });
    if (parsed.length > LIMITS.terms)
        return { kind: "tooBig" };
    let dice = 0;
    for (const t of parsed) {
        if (t.count === null) {
            if (t.faces > LIMITS.number)
                return { kind: "tooBig" };
            continue;
        }
        if (t.count > LIMITS.dice || t.faces > LIMITS.faces)
            return { kind: "tooBig" };
        if (t.count < 1 || t.faces < 1)
            return { kind: "invalid" };
        dice += t.count;
    }
    if (dice > LIMITS.dice)
        return { kind: "tooBig" };
    const terms = parsed.map((t) => {
        if (t.count === null)
            return { sign: t.sign, rolls: null, value: t.faces };
        const rolls = Array.from({ length: t.count }, () => 1 + Math.floor(random() * t.faces));
        return { sign: t.sign, rolls, value: rolls.reduce((a, b) => a + b, 0) };
    });
    const total = terms.reduce((n, t) => n + t.sign * t.value, 0);
    if (dice === 0)
        return { kind: "ok", total, line: null };
    if (dice > LIMITS.shownDice)
        return { kind: "ok", total, line: `🎲 ${expr}: **${num(total)}**` };
    const shown = terms
        .map((t, i) => {
        const text = t.rolls ? `[${t.rolls.map(num).join(", ")}]` : num(t.value);
        if (i === 0)
            return t.sign < 0 ? `-${text}` : text;
        return `${t.sign < 0 ? "-" : "+"} ${text}`;
    })
        .join(" ");
    return { kind: "ok", total, line: `🎲 ${expr}: ${shown} = **${num(total)}**` };
}
/** "Vagro 2d6 + 3" → { name: "Vagro", value: "2d6+3" }: o valor é a última palavra; null se faltar nome ou valor. */
export function splitNameAndValue(args) {
    const tokens = args.replace(/\s*([+-])\s*/g, "$1").trim().split(/\s+/).filter(Boolean);
    if (tokens.length < 2)
        return null;
    return { name: tokens.slice(0, -1).join(" "), value: tokens[tokens.length - 1] };
}
