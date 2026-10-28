import { ButtonStyle, ComponentType, type APIEmbed } from "discord.js";
import { characterBuffsCards } from "../buffs/cards.js";
import { inventarioCards } from "../characters/embeds/inventario.js";
import { magiasCards } from "../characters/embeds/magias.js";
import { chunkMessages } from "../characters/embeds/pack.js";
import { personagemCards } from "../characters/embeds/personagem.js";
import { personagensCards } from "../characters/embeds/personagens.js";
import { statusCards } from "../characters/embeds/status.js";
import type { CharacterData, CharacterStatus } from "../characters/kit/types/character.js";
import type { LinkStore } from "../links/store.js";
import { lookup, type Noun } from "./lookup.js";
import type { ButtonRow, Command, MessageLike, ReplyOptions } from "./registry.js";

export interface CharacterDeps {
  list(): Promise<CharacterData[]>;
  loadStatus(id: string): Promise<CharacterStatus | null>;
  /** Retrato como PNG para a miniatura do cartão (undefined se não houver ou for inválido). */
  portrait(retrato: string | undefined): Promise<Buffer | undefined>;
  /** Personagem de cada conta (!eu sou); sem ele, o nome é sempre obrigatório. */
  links?: LinkStore;
}

const READ_ERROR = "Não consegui ler o Grimório agora. Tente de novo em instantes.";
export const PORTRAIT_FILE = "retrato.png";

/** Primeira mensagem responde ao pedido (com o retrato e os botões); o excesso de cartões segue no canal. */
export async function sendCards(
  message: MessageLike,
  embeds: APIEmbed[],
  files?: ReplyOptions["files"],
  components?: ButtonRow[],
): Promise<void> {
  const [first, ...rest] = chunkMessages(embeds);
  await message.reply({ embeds: first, ...(files ? { files } : {}), ...(components ? { components } : {}) });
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

export const LINK_HINT = "`!eu sou NomeDoPersonagem`";

/**
 * O personagem pedido: pelo nome digitado ou, sem nome, o vinculado à conta (!eu sou).
 * Quando não dá para achar um só, já responde ao usuário e devolve null.
 */
export async function resolveCharacter(
  deps: { list(): Promise<CharacterData[]>; links?: LinkStore },
  message: MessageLike,
  query: string,
  noun: Noun,
): Promise<CharacterData | null> {
  if (!query) {
    const link = deps.links
      ? await deps.links.get(message.author.id).catch((err: unknown) => {
          console.error("Falha ao ler os vínculos:", err);
          return undefined;
        })
      : undefined;
    if (!link) {
      const hint = deps.links ? ` ou diga quem você é com ${LINK_HINT} e use sem o nome` : "";
      await message.reply({ content: `Use \`${noun.usage}\`${hint}.` });
      return null;
    }
    const list = await readCharacters(deps, message);
    if (!list) return null;
    const mine = list.find((c) => c.id === link.characterId);
    if (!mine) await message.reply({ content: `O seu personagem não está mais no Grimório. Use ${LINK_HINT} de novo.` });
    return mine ?? null;
  }
  const list = await readCharacters(deps, message);
  if (!list) return null;
  const found = lookup(list, query, noun);
  if (found.kind === "reply") {
    await message.reply({ content: found.content });
    return null;
  }
  return found.item;
}

type Build = (c: CharacterData, thumbnail: string | undefined) => Promise<APIEmbed[]>;

interface Spec {
  name: string;
  aliases?: string[];
  description: string;
  /** Botão que troca o cartão para esta tela. */
  button: { label: string; emoji: string };
  build(deps: CharacterDeps): Build;
}

const SPECS: Spec[] = [
  {
    name: "personagem",
    button: { label: "Ficha", emoji: "📜" },
    description: "Ficha completa: recursos, perfil, habilidades e mais.",
    build: () => async (c, thumb) => personagemCards(c, thumb),
  },
  {
    name: "status",
    button: { label: "Status", emoji: "📊" },
    description: "Recursos e todos os atributos, com o total de pontos.",
    build: (deps) => async (c, thumb) => statusCards(c, await deps.loadStatus(c.id), thumb),
  },
  {
    name: "inventario",
    button: { label: "Inventário", emoji: "🎒" },
    aliases: ["inventário"],
    description: "Equipamentos, mochila e moedas.",
    build: () => async (c, thumb) => inventarioCards(c, thumb),
  },
  {
    name: "magias",
    button: { label: "Magias", emoji: "📖" },
    description: "Magias conhecidas, agrupadas por categoria.",
    build: () => async (c, thumb) => magiasCards(c, thumb),
  },
  {
    name: "meusbuffs",
    button: { label: "Buffs", emoji: "✨" },
    aliases: ["buffsde"],
    description: "Buffs que o personagem já liberou em cada status, de acordo com o valor dele, e os próximos marcos.",
    build: (deps) => async (c, thumb) => characterBuffsCards(c, await deps.loadStatus(c.id), thumb),
  },
];

/** Prefixo dos botões dos cartões: `ficha:<tela>:<id do personagem>`. */
const BUTTON_PREFIX = "ficha";

/** Uma linha de botões, um por tela; a tela atual fica destacada e desativada. */
export function viewButtons(characterId: string, current: string): ButtonRow[] {
  return [
    {
      type: ComponentType.ActionRow,
      components: SPECS.map((s) => ({
        type: ComponentType.Button,
        style: s.name === current ? ButtonStyle.Primary : ButtonStyle.Secondary,
        label: s.button.label,
        emoji: { name: s.button.emoji },
        custom_id: `${BUTTON_PREFIX}:${s.name}:${characterId}`,
        disabled: s.name === current,
      })),
    },
  ];
}

/** Os cartões de uma tela, com o retrato anexado como miniatura. */
async function renderView(spec: Spec, deps: CharacterDeps, c: CharacterData) {
  const png = await deps.portrait(c.retrato);
  const embeds = await spec.build(deps)(c, png ? `attachment://${PORTRAIT_FILE}` : undefined);
  return { embeds, files: png ? [{ attachment: png, name: PORTRAIT_FILE }] : undefined };
}

function characterCommand(spec: Spec, deps: CharacterDeps): Command {
  const noun = { one: "personagem", many: "personagens", usage: `!${spec.name} NomeDoPersonagem` };
  return {
    name: spec.name,
    aliases: spec.aliases,
    usage: deps.links ? `!${spec.name} [nome]` : `!${spec.name} <nome>`,
    description: spec.description,
    example: `!${spec.name} preccis`,
    async run(message, args) {
      const c = await resolveCharacter(deps, message, args, noun);
      if (!c) return;
      let view: Awaited<ReturnType<typeof renderView>>;
      try {
        view = await renderView(spec, deps, c);
      } catch (err) {
        console.error(`Falha ao montar !${spec.name} de ${c.id}:`, err);
        await message.reply({ content: READ_ERROR });
        return;
      }
      await sendCards(message, view.embeds, view.files, viewButtons(c.id, spec.name));
    },
  };
}

/** O mínimo de um clique em botão do discord.js que os cartões usam (facilita os testes). */
export interface ButtonClickLike {
  customId: string;
  /** Avisa o Discord que a mensagem vai mudar (o clique tem só 3 s para ser respondido). */
  deferUpdate(): Promise<unknown>;
  /** Troca a mensagem do botão. */
  editReply(options: ReplyOptions): Promise<unknown>;
  /** Mensagem extra depois do clique. */
  followUp(options: ReplyOptions): Promise<unknown>;
}

/**
 * Cliques nos botões dos cartões: relê a ficha (sempre atual) e troca o conteúdo da mensagem.
 * Devolve false se o botão não é dos cartões de personagem.
 */
export function createCharacterButtons(deps: CharacterDeps) {
  return async function handle(click: ButtonClickLike): Promise<boolean> {
    const [prefix, view, id] = click.customId.split(":");
    const spec = SPECS.find((s) => s.name === view);
    if (prefix !== BUTTON_PREFIX || !spec || !id) return false;
    await click.deferUpdate();
    try {
      const c = (await deps.list()).find((x) => x.id === id);
      if (!c) {
        await click.followUp({ content: "Esse personagem não está mais no Grimório.", ephemeral: true });
        return true;
      }
      const { embeds, files } = await renderView(spec, deps, c);
      const [first, ...rest] = chunkMessages(embeds);
      // `attachments: []` troca o retrato antigo pelo novo (ou o tira, se a ficha ficou sem).
      await click.editReply({ embeds: first, components: viewButtons(c.id, spec.name), attachments: [], ...(files ? { files } : {}) });
      for (const part of rest) await click.followUp({ embeds: part });
    } catch (err) {
      console.error(`Falha no botão ${click.customId}:`, err);
      await click.followUp({ content: READ_ERROR, ephemeral: true }).catch(() => undefined);
    }
    return true;
  };
}

/** !personagens e os comandos de um personagem (!personagem, !status, !inventario, !magias, !meusbuffs). */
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
