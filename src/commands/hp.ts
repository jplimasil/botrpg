import type { CharacterData } from "../characters/kit/types/character.js";
import { num, safe } from "../characters/embeds/format.js";
import { hpCard, type HpKind } from "../combat/card.js";
import { rollExpression, splitNameAndValue, type Random } from "../combat/dice.js";
import type { CombatResource, HpChange } from "../combat/hp.js";
import type { LinkStore } from "../links/store.js";
import { LINK_HINT, PORTRAIT_FILE, resolveCharacter } from "./personagem.js";
import type { Command, MessageLike } from "./registry.js";

interface BaseDeps {
  list(): Promise<CharacterData[]>;
  portrait(retrato: string | undefined): Promise<Buffer | undefined>;
  random?: Random;
  /** Personagem de cada conta (!eu sou): com ele, `!dano 12` vale para o próprio personagem. */
  links?: LinkStore;
}

export interface HpDeps extends BaseDeps {
  applyHp(id: string, delta: number): Promise<HpChange>;
}

export interface ResourceDeps extends BaseDeps {
  applyResource(id: string, key: CombatResource, delta: number): Promise<HpChange>;
}

const SAVE_ERROR = "Não consegui salvar no Grimório agora. Nada foi alterado.";
const TOO_BIG = "Valor grande demais: até 100 dados, 1.000.000 faces e 1.000.000.000 por número.";

interface Spec {
  resource: CombatResource;
  sign: 1 | -1;
  description: string;
  example: string;
  aliases?: string[];
  /** Resposta quando não há o que mudar (já zerado ou já cheio); sem ela, aplica assim mesmo. */
  nothing?: string;
}

const SPECS: Record<HpKind, Spec> = {
  dano: { description: "Aplica dano na vida de um personagem (número ou dados).", example: "!dano vagro 2d6+3", resource: "hp", sign: -1 },
  cura: { description: "Cura a vida de um personagem (número ou dados).", example: "!cura aya 15", resource: "hp", sign: 1, nothing: "já está com a vida cheia" },
  gastarmana: {
    description: "Tira mana de um personagem (número ou dados). Também funciona como !reduzirmana.",
    example: "!gastarmana aya 10",
    aliases: ["reduzirmana"],
    resource: "mp",
    sign: -1,
    nothing: "já está sem mana",
  },
  recuperarmana: {
    description: "Devolve mana a um personagem (número ou dados).",
    example: "!recuperarmana aya 10",
    resource: "mp",
    sign: 1,
    nothing: "já está com a mana cheia",
  },
  gastarenergia: {
    description: "Tira energia de um personagem (número ou dados). Também funciona como !reduzirenergia.",
    example: "!gastarenergia vagro 5",
    aliases: ["reduzirenergia"],
    resource: "energia",
    sign: -1,
    nothing: "já está sem energia",
  },
  recuperarenergia: {
    description: "Devolve energia a um personagem (número ou dados).",
    example: "!recuperarenergia vagro 5",
    resource: "energia",
    sign: 1,
    nothing: "já está com a energia cheia",
  },
};

export const authorName = (m: MessageLike) => m.member?.displayName ?? m.author.displayName ?? m.author.username ?? "alguém";

function hpCommand(kind: HpKind, deps: BaseDeps, apply: ResourceDeps["applyResource"]): Command {
  const spec = SPECS[kind];
  const usage =
    `Use \`!${kind} NomeDoPersonagem 12\` ou \`!${kind} NomeDoPersonagem 2d6+3\`` +
    (deps.links ? ` (com ${LINK_HINT}, só \`!${kind} 12\` vale para o seu personagem).` : ".");
  const noun = { one: "personagem", many: "personagens", usage: `!${kind} NomeDoPersonagem 12` };
  return {
    name: kind,
    aliases: spec.aliases,
    usage: deps.links ? `!${kind} [nome] <valor>` : `!${kind} <nome> <valor>`,
    description: spec.description,
    example: spec.example,
    // Em combate, golpes seguidos no mesmo canal não podem ser ignorados.
    cooldownMs: 0,
    async run(message, args) {
      // Só o valor (ex.: `!dano 2d6+3`): o personagem vinculado à conta.
      const onlyValue = args.replace(/\s*([+-])\s*/g, "$1").trim();
      const split = splitNameAndValue(args) ?? (deps.links && onlyValue && !/\s/.test(onlyValue) ? { name: "", value: onlyValue } : null);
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
      const c = await resolveCharacter(deps, message, split.name, noun);
      if (!c) return;
      const now = c[spec.resource];
      if (spec.nothing && (spec.sign > 0 ? now.current >= now.max : now.current <= 0)) {
        await message.reply({ content: `${safe(c.name)} ${spec.nothing}.` });
        return;
      }
      let change: HpChange;
      try {
        change = await apply(c.id, spec.resource, spec.sign * roll.total);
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
  const apply: ResourceDeps["applyResource"] = (id, _key, delta) => deps.applyHp(id, delta);
  return [hpCommand("dano", deps, apply), hpCommand("cura", deps, apply)];
}

/** Gastar e recuperar mana e energia, do mesmo jeito que !dano e !cura. */
export function createResourceCommands(deps: ResourceDeps): Command[] {
  const kinds: HpKind[] = ["gastarmana", "recuperarmana", "gastarenergia", "recuperarenergia"];
  return kinds.map((kind) => hpCommand(kind, deps, deps.applyResource));
}
