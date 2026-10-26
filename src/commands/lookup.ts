import { escapeMarkdown } from "discord.js";
import { findByName, type Named } from "../scenarios/find.js";
import { clip } from "../util/text.js";

export interface Noun {
  one: string;
  many: string;
  /** Exemplo de uso mostrado quando falta o nome, ex.: "!personagem NomeDoPersonagem". */
  usage: string;
}

export type LookupResult<T> = { kind: "found"; item: T } | { kind: "reply"; content: string };

/** Quanto do texto digitado volta na resposta (nomes enormes estourariam o limite do Discord). */
const MAX_ECHO = 60;

/** Busca flexível por nome e, quando não há um resultado único, a resposta pronta para o usuário. */
export function lookup<T extends Named>(list: T[], query: string, noun: Noun): LookupResult<T> {
  const found = findByName(list, query);
  const name = (item: T) => escapeMarkdown(item.name);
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
