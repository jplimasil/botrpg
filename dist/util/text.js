/** Corta o texto em `max` caracteres, terminando com "…" quando corta. */
export function clip(text, max) {
    const chars = Array.from(text);
    return chars.length <= max ? text : `${chars.slice(0, max - 1).join("")}…`;
}
/** Junta linhas em mensagens de no máximo `max` caracteres (linha maior que o limite é cortada). */
export function joinLines(lines, max) {
    const out = [];
    let current = "";
    for (const raw of lines) {
        const line = clip(raw, max);
        if (current && current.length + 1 + line.length > max) {
            out.push(current);
            current = line;
        }
        else {
            current = current ? `${current}\n${line}` : line;
        }
    }
    if (current)
        out.push(current);
    return out;
}
