import { escapeMarkdown } from "discord.js";
import { BUFFS_USAGE, buffsCards, buffsListCards } from "../buffs/cards.js";
import { STATUS_BUFFS, type StatusBuffs } from "../buffs/data.js";
import { findByName } from "../scenarios/find.js";
import { clip } from "../util/text.js";
import { sendCards } from "./personagem.js";
import type { Command } from "./registry.js";

const MAX_ECHO = 60;

type Found = { kind: "found"; item: StatusBuffs } | { kind: "reply"; content: string };

/** Busca pelo nome ou apelido (ex.: "Constituição", como está na ficha), sem repetir o mesmo status. */
export function findStatus(query: string, list: readonly StatusBuffs[] = STATUS_BUFFS): Found {
  const entries = list.flatMap((status) => [status.name, ...(status.aliases ?? [])].map((name) => ({ name, status })));
  const found = findByName(entries, query);
  const unique = (items: { status: StatusBuffs }[]) => [...new Set(items.map((i) => i.status))];
  switch (found.kind) {
    case "found":
      return { kind: "found", item: found.item.status };
    case "empty":
      return { kind: "reply", content: BUFFS_USAGE };
    case "ambiguous": {
      const items = unique(found.items);
      if (items.length === 1) return { kind: "found", item: items[0] };
      return { kind: "reply", content: `Encontrei vários status: ${items.map((s) => `• ${s.name}`).join(" ")} — digite o nome completo.` };
    }
    case "notFound": {
      const suggestions = unique(found.suggestions);
      const hint = suggestions.length > 0 ? ` Você quis dizer: ${suggestions.map((s) => s.name).join(", ")}?` : "";
      return {
        kind: "reply",
        content: `Não encontrei nenhum status com “${escapeMarkdown(clip(query.trim(), MAX_ECHO))}”.${hint} Digite \`!buffs\` para ver a lista.`,
      };
    }
  }
}

/** !buffs: lista os status; !buffs <status>: os ganhos de cada nível daquele status. */
export function createBuffsCommand(): Command {
  return {
    name: "buffs",
    aliases: ["buff"],
    usage: "!buffs [status]",
    description: "Ganhos de cada status por nível. Sem nome, lista todos os status.",
    example: "!buffs força",
    async run(message, args) {
      if (!args) {
        await sendCards(message, buffsListCards());
        return;
      }
      const found = findStatus(args);
      if (found.kind === "reply") {
        await message.reply({ content: found.content });
        return;
      }
      await sendCards(message, buffsCards(found.item));
    },
  };
}
