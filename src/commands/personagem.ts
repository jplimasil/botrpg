import type { APIEmbed } from "discord.js";
import { inventarioCards } from "../characters/embeds/inventario.js";
import { magiasCards } from "../characters/embeds/magias.js";
import { chunkMessages } from "../characters/embeds/pack.js";
import { personagemCards } from "../characters/embeds/personagem.js";
import { personagensCards } from "../characters/embeds/personagens.js";
import { statusCards } from "../characters/embeds/status.js";
import type { CharacterData, CharacterStatus } from "../characters/kit/types/character.js";
import { lookup } from "./lookup.js";
import type { Command, MessageLike, ReplyOptions } from "./registry.js";

export interface CharacterDeps {
  list(): Promise<CharacterData[]>;
  loadStatus(id: string): Promise<CharacterStatus | null>;
  /** Retrato como PNG para a miniatura do cartão (undefined se não houver ou for inválido). */
  portrait(retrato: string | undefined): Promise<Buffer | undefined>;
}

const READ_ERROR = "Não consegui ler o Grimório agora. Tente de novo em instantes.";
export const PORTRAIT_FILE = "retrato.png";

/** Primeira mensagem responde ao pedido (com o retrato); o excesso de cartões segue no canal. */
async function sendCards(message: MessageLike, embeds: APIEmbed[], files?: ReplyOptions["files"]): Promise<void> {
  const [first, ...rest] = chunkMessages(embeds);
  await message.reply({ embeds: first, ...(files ? { files } : {}) });
  for (const embedsPart of rest) await message.channel.send({ embeds: embedsPart });
}

/** Lê as fichas; em caso de falha já responde ao usuário e devolve null. */
export async function readCharacters(deps: Pick<CharacterDeps, "list">, message: MessageLike): Promise<CharacterData[] | null> {
  await message.channel.sendTyping().catch(() => undefined);
  try {
    return await deps.list();
  } catch (err) {
    console.error("Falha ao listar personagens:", err);
    await message.reply({ content: READ_ERROR });
    return null;
  }
}

type Build = (c: CharacterData, thumbnail: string | undefined) => Promise<APIEmbed[]>;

interface Spec {
  name: string;
  aliases?: string[];
  description: string;
  build(deps: CharacterDeps): Build;
}

const SPECS: Spec[] = [
  {
    name: "personagem",
    description: "Ficha completa: recursos, perfil, habilidades e mais.",
    build: () => async (c, thumb) => personagemCards(c, thumb),
  },
  {
    name: "status",
    description: "Recursos e todos os atributos, com o total de pontos.",
    build: (deps) => async (c, thumb) => statusCards(c, await deps.loadStatus(c.id), thumb),
  },
  {
    name: "inventario",
    aliases: ["inventário"],
    description: "Equipamentos, mochila e moedas.",
    build: () => async (c, thumb) => inventarioCards(c, thumb),
  },
  {
    name: "magias",
    description: "Magias conhecidas, agrupadas por categoria.",
    build: () => async (c, thumb) => magiasCards(c, thumb),
  },
];

function characterCommand(spec: Spec, deps: CharacterDeps): Command {
  const noun = { one: "personagem", many: "personagens", usage: `!${spec.name} NomeDoPersonagem` };
  const build = spec.build(deps);
  return {
    name: spec.name,
    aliases: spec.aliases,
    usage: `!${spec.name} <nome>`,
    description: spec.description,
    example: `!${spec.name} preccis`,
    async run(message, args) {
      if (!args) {
        await message.reply({ content: `Use \`${noun.usage}\`.` });
        return;
      }
      const list = await readCharacters(deps, message);
      if (!list) return;
      const found = lookup(list, args, noun);
      if (found.kind === "reply") {
        await message.reply({ content: found.content });
        return;
      }
      const c = found.item;
      let embeds: APIEmbed[];
      let png: Buffer | undefined;
      try {
        png = await deps.portrait(c.retrato);
        embeds = await build(c, png ? `attachment://${PORTRAIT_FILE}` : undefined);
      } catch (err) {
        console.error(`Falha ao montar !${spec.name} de ${c.id}:`, err);
        await message.reply({ content: READ_ERROR });
        return;
      }
      await sendCards(message, embeds, png ? [{ attachment: png, name: PORTRAIT_FILE }] : undefined);
    },
  };
}

/** !personagens e os comandos de um personagem (!personagem, !status, !inventario, !magias). */
export function createCharacterCommands(deps: CharacterDeps): Command[] {
  const personagens: Command = {
    name: "personagens",
    usage: "!personagens",
    description: "Lista todos os personagens do Grimório.",
    example: "!personagens",
    async run(message) {
      const list = await readCharacters(deps, message);
      if (list) await sendCards(message, personagensCards(list));
    },
  };
  return [personagens, ...SPECS.map((spec) => characterCommand(spec, deps))];
}
