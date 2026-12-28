import { footer, num, resourceSections, safe } from "./format.js";
import { packCards } from "./pack.js";
function group(attrs) {
    if (attrs.length === 0)
        return ["Sem atributos."];
    const total = attrs.reduce((n, a) => n + a.value, 0);
    return [...attrs.map((a) => `${safe(a.name)} **${num(a.value)}**`), `Total: **${num(total)} pontos**`];
}
/** Recursos e atributos (Requisitos e Rolagem) com o total de pontos de cada grupo. */
export function statusCards(c, status, thumbnail) {
    const attributes = status
        ? [
            { name: "📐 Requisitos", lines: group(status.requisitos) },
            { name: "🎲 Rolagem", lines: group(status.rolagem) },
        ]
        : [{ name: "📐 Atributos", lines: [`${safe(c.name)} ainda não tem status salvos no Grimório.`] }];
    return packCards({ title: `📊 Status — ${safe(c.name)}`, footer: footer(c.name, "status"), thumbnail }, [...resourceSections(c), ...attributes]);
}
