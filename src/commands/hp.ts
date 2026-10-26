import type { CharacterData } from "../characters/kit/types/character.js";
import { num, safe } from "../characters/embeds/format.js";
import { hpCard, type HpKind } from "../combat/card.js";
import { rollExpression, splitNameAndValue, type Random } from "../combat/dice.js";
import type { HpChange } from "../combat/hp.js";
import { lookup } from "./lookup.js";
import { readCharacters, PORTRAIT_FILE } from "./personagem.js";
import type { Command, MessageLike } from "./registry.js";

export interface HpDeps {
  list(): Promise<CharacterData[]>;
  applyHp(id: string, delta: number): Promise<HpChange>;
  portrait(retrato: string | undefined): Promise<Buffer | undefined>;
  random?: Random;
}

const SAVE_ERROR = "Não consegui salvar no Grimório agora. Nada foi alterado.";
const TOO_BIG = "Valor grande demais: até 100 dados, 1.000.000 faces e 1.000.000.000 por número.";

const SPECS: Record<HpKind, { description: string; example: string; sign: 1 | -1 }> = {
  dano: { description: "Aplica dano na vida de um personagem (número ou dados).", example: "!dano vagro 2d6+3", sign: -1 },
  cura: { description: "Cura a vida de um personagem (número ou dados).", example: "!cura aya 15", sign: 1 },
};

const authorName = (m: MessageLike) => m.member?.displayName ?? m.author.displayName ?? m.author.username ?? "alguém";

function hpCommand(kind: HpKind, deps: HpDeps): Command {
  const spec = SPECS[kind];
  const usage = `Use \`!${kind} NomeDoPersonagem 12\` ou \`!${kind} NomeDoPersonagem 2d6+3\`.`;
  const noun = { one: "personagem", many: "personagens", usage: `!${kind} NomeDoPersonagem 12` };
  return {
    name: kind,
    usage: `!${kind} <nome> <valor>`,
    description: spec.description,
    example: spec.example,
    // Em combate, golpes seguidos no mesmo canal não podem ser ignorados.
    cooldownMs: 0,
    async run(message, args) {
      const split = splitNameAndValue(args);
      const roll = split ? rollExpression(split.value, deps.random) : ({ kind: "invalid" } as const);
      if (!split || roll.kind === "invalid") {
        await message.reply({ content: usage });
        return;
      }
      if (roll.kind === "tooBig") {
        await message.reply({ content: TOO_BIG });
        return;
      }
      if (roll.total <= 0) {
        await message.reply({ content: `O valor precisa ser maior que zero (deu ${num(roll.total)}).` });
        return;
      }
      const list = await readCharacters(deps, message);
      if (!list) return;
      const found = lookup(list, split.name, noun);
      if (found.kind === "reply") {
        await message.reply({ content: found.content });
        return;
      }
      const c = found.item;
      if (kind === "cura" && c.hp.current >= c.hp.max) {
        await message.reply({ content: `${safe(c.name)} já está com a vida cheia.` });
        return;
      }
      let change: HpChange;
      try {
        change = await deps.applyHp(c.id, spec.sign * roll.total);
      } catch (err) {
        console.error(`Falha ao aplicar !${kind} em ${c.id}:`, err);
        await message.reply({ content: SAVE_ERROR });
        return;
      }
      const png = await deps.portrait(c.retrato).catch(() => undefined);
      const card = hpCard({
        kind,
        name: c.name,
        change,
        amount: roll.total,
        line: roll.line,
        author: authorName(message),
        thumbnail: png ? `attachment://${PORTRAIT_FILE}` : undefined,
      });
      await message.reply({ embeds: [card], ...(png ? { files: [{ attachment: png, name: PORTRAIT_FILE }] } : {}) });
    },
  };
}

/** !dano e !cura: alteram a vida no Grimório (o site mostra a mudança na hora). */
export function createHpCommands(deps: HpDeps): Command[] {
  return [hpCommand("dano", deps), hpCommand("cura", deps)];
}
