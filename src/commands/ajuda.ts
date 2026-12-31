import { packCards } from "../characters/embeds/pack.js";
import type { Command } from "./registry.js";

/** !ajuda: gerado a partir da lista de comandos (lida na hora), então um comando novo aparece sozinho. */
export function createAjudaCommand(commands: readonly Command[]): Command {
  return {
    name: "ajuda",
    aliases: ["comandos", "help"],
    usage: "!ajuda",
    description: "Mostra esta lista de comandos. Também funciona como !comandos e !help.",
    example: "!ajuda",
    async run(message) {
      const sections = commands.filter((c) => !c.hidden).map((c) => ({ name: c.usage, lines: [`${c.description}\nEx.: \`${c.example}\``] }));
      await message.reply({ embeds: packCards({ title: "📖 Comandos do Grimório", footer: "Grimório Arcano" }, sections) });
    },
  };
}
