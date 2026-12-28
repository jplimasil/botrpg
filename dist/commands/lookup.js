import { escapeMarkdown } from "discord.js";
import { findByName } from "../scenarios/find.js";
import { clip } from "../util/text.js";
/** Quanto do texto digitado volta na resposta (nomes enormes estourariam o limite do Discord). */
const MAX_ECHO = 60;
/** Busca flexível por nome e, quando não há um resultado único, a resposta pronta para o usuário. */
export function lookup(list, query, noun) {
    const found = findByName(list, query);
    const name = (item) => escapeMarkdown(item.name);
    switch (found.kind) {
        case "found":
            return found;
        case "empty":
            return { kind: "reply", content: `Use \`${noun.usage}\`.` };
        case "ambiguous":
            return {
                kind: "reply",
                content: `Encontrei vários ${noun.many}: ${found.items.map((i) => `• ${name(i)}`).join(" ")} — digite o nome completo.`,
            };
        case "notFound": {
            const hint = found.suggestions.length > 0 ? ` Você quis dizer: ${found.suggestions.map(name).join(", ")}?` : "";
            return { kind: "reply", content: `Não encontrei nenhum ${noun.one} com “${escapeMarkdown(clip(query.trim(), MAX_ECHO))}”.${hint}` };
        }
    }
}
