import { num, safe } from "../characters/embeds/format.js";
import { packCards } from "../characters/embeds/pack.js";
import type { CharacterData } from "../characters/kit/types/character.js";
import { normalize } from "../scenarios/find.js";
import { readCharacters, sendCards } from "./personagem.js";
import type { Command } from "./registry.js";

interface Ranking {
  key: string;
  aliases: string[];
  title: string;
  value(c: CharacterData): number;
  format(n: number): string;
}

const RANKINGS: Ranking[] = [
  { key: "nivel", aliases: ["nivel", "niveis", "level", "lvl", "nv"], title: "Nível", value: (c) => c.level, format: (n) => `nível ${num(n)}` },
  { key: "xp", aliases: ["xp", "experiencia"], title: "Experiência", value: (c) => c.xp, format: (n) => `${num(n)} xp` },
  { key: "ouro", aliases: ["ouro"], title: "Ouro", value: (c) => c.moedas.ouro, format: (n) => `${num(n)} ouro` },
  { key: "aco", aliases: ["aco"], title: "Aço", value: (c) => c.moedas.aco, format: (n) => `${num(n)} aço` },
  { key: "asteri", aliases: ["asteri"], title: "Asteri", value: (c) => c.moedas.asteri, format: (n) => `${num(n)} asteri` },
  {
    key: "popularidade",
    aliases: ["popularidade", "pop", "fama"],
    title: "Popularidade",
    value: (c) => c.popularidade.current,
    format: (n) => `${num(n)} de popularidade`,
  },
];

const OPTIONS = "nível, xp, ouro, aço, asteri ou popularidade";
const MEDALS = ["🥇", "🥈", "🥉"];

/** Linhas do ranking; empates dividem a posição (1, 2, 2, 4) e ficam em ordem alfabética. */
export function rankingLines(list: CharacterData[], r: Ranking): string[] {
  const sorted = [...list].sort((a, b) => r.value(b) - r.value(a) || a.name.localeCompare(b.name, "pt-BR"));
  let position = 0;
  return sorted.map((c, i) => {
    if (i === 0 || r.value(c) !== r.value(sorted[i - 1])) position = i + 1;
    const mark = MEDALS[position - 1] ?? `\`${position}.\``;
    return `${mark} **${safe(c.name)}** — ${r.format(r.value(c))}`;
  });
}

export function findRanking(word: string): Ranking | undefined {
  const w = normalize(word);
  return RANKINGS.find((r) => r.aliases.includes(w));
}

/** !ranking [campo]: tabela do grupo por nível, xp, moedas ou popularidade. */
export function createRankingCommand(deps: { list(): Promise<CharacterData[]> }): Command {
  return {
    name: "ranking",
    aliases: ["top"],
    usage: "!ranking [campo]",
    description: `Tabela do grupo por ${OPTIONS}. Sem campo, é por nível.`,
    example: "!ranking ouro",
    async run(message, args) {
      const r = args ? findRanking(args) : RANKINGS[0];
      if (!r) {
        await message.reply({ content: `Não conheço esse ranking. Use \`!ranking\` com ${OPTIONS}.` });
        return;
      }
      const list = await readCharacters(deps, message);
      if (!list) return;
      const lines = list.length > 0 ? rankingLines(list, r) : ["Nenhum personagem no Grimório."];
      await sendCards(message, packCards({ title: `🏆 Ranking — ${r.title}`, descriptionLines: lines, footer: `Grimório Arcano · !ranking ${OPTIONS}` }, []));
    },
  };
}
