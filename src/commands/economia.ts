import type { APIEmbed } from "discord.js";
import { COLOR, num, safe } from "../characters/embeds/format.js";
import type { CharacterData, MoedaKey } from "../characters/kit/types/character.js";
import { coinLabel, parseCoin, type CoinResult, type ItemResult } from "../economy/move.js";
import type { LinkStore } from "../links/store.js";
import { authorName } from "./hp.js";
import { lookup } from "./lookup.js";
import { LINK_HINT, readCharacters } from "./personagem.js";
import type { Command, MessageLike } from "./registry.js";

export interface EconomyDeps {
  list(): Promise<CharacterData[]>;
  links?: LinkStore;
  transferCoins(fromId: string, toId: string, coin: MoedaKey, amount: number): Promise<CoinResult>;
  transferItem(fromId: string, toId: string, query: string, quantity: number): Promise<ItemResult>;
}

const SAVE_ERROR = "Não consegui salvar no Grimório agora. Nada foi alterado.";
const MAX_AMOUNT = 1_000_000_000_000;

const footer = (m: MessageLike) => ({ text: `Feito por ${authorName(m)} · Grimório Arcano` });

/** "50", "1.000" → número inteiro positivo; undefined se não for. */
function parseAmount(word: string | undefined): number | undefined {
  if (!word || !/^\d{1,3}(\.\d{3})*$|^\d+$/.test(word)) return undefined;
  const n = Number(word.replace(/\./g, ""));
  return n > 0 && n <= MAX_AMOUNT ? n : undefined;
}

/**
 * Quem paga ou dá é sempre o personagem da conta (!eu sou), e quem recebe é buscado pelo nome.
 * Responde e devolve null quando falta algo.
 */
async function resolvePair(
  deps: EconomyDeps,
  message: MessageLike,
  targetName: string,
  verb: string,
): Promise<{ me: CharacterData; target: CharacterData } | null> {
  const link = deps.links ? await deps.links.get(message.author.id).catch(() => undefined) : undefined;
  if (!link) {
    await message.reply({ content: `Para ${verb}, primeiro diga quem você é com ${LINK_HINT}.` });
    return null;
  }
  const list = await readCharacters(deps, message);
  if (!list) return null;
  const me = list.find((c) => c.id === link.characterId);
  if (!me) {
    await message.reply({ content: `O seu personagem não está mais no Grimório. Use ${LINK_HINT} de novo.` });
    return null;
  }
  const found = lookup(list, targetName, { one: "personagem", many: "personagens", usage: `!${verb} NomeDoPersonagem` });
  if (found.kind === "reply") {
    await message.reply({ content: found.content });
    return null;
  }
  if (found.item.id === me.id) {
    await message.reply({ content: `${safe(me.name)} não pode ${verb} para si mesmo.` });
    return null;
  }
  return { me, target: found.item };
}

function pagarCommand(deps: EconomyDeps): Command {
  const usage = "Use `!pagar NomeDoPersonagem 50 ouro` (moedas: ouro, aço ou asteri; sem moeda, é ouro).";
  return {
    name: "pagar",
    usage: "!pagar <nome> <valor> [moeda]",
    description: "Seu personagem paga moedas (ouro, aço ou asteri) a outro. Precisa do `!eu sou`.",
    example: "!pagar aya 50 ouro",
    cooldownMs: 0,
    async run(message, args) {
      const tokens = args.split(/\s+/).filter(Boolean);
      const coin = tokens.length > 0 ? parseCoin(tokens[tokens.length - 1]) : undefined;
      if (coin) tokens.pop();
      const amount = parseAmount(tokens.pop());
      const name = tokens.join(" ");
      if (!amount || !name) {
        await message.reply({ content: usage });
        return;
      }
      const key = coin ?? "ouro";
      const pair = await resolvePair(deps, message, name, "pagar");
      if (!pair) return;
      const { me, target } = pair;
      let result: CoinResult;
      try {
        result = await deps.transferCoins(me.id, target.id, key, amount);
      } catch (err) {
        console.error(`Falha ao pagar de ${me.id} para ${target.id}:`, err);
        await message.reply({ content: SAVE_ERROR });
        return;
      }
      const label = coinLabel(key);
      if (result.kind === "insufficient") {
        await message.reply({ content: `${safe(me.name)} só tem ${num(result.have)} ${label}.` });
        return;
      }
      const card: APIEmbed = {
        title: `💰 ${safe(me.name)} pagou ${num(amount)} ${label} para ${safe(target.name)}`,
        color: COLOR,
        description: [
          `**${safe(me.name)}**: ${num(result.before.from)} → ${num(result.from[key])} ${label}`,
          `**${safe(target.name)}**: ${num(result.before.to)} → ${num(result.to[key])} ${label}`,
        ].join("\n"),
        footer: footer(message),
      };
      await message.reply({ embeds: [card] });
    },
  };
}

/** "2 poção de cura para aya" → quantidade, item e quem recebe ("para" separa nomes com espaço). */
export function parseGive(args: string): { quantity: number; item: string; target: string } | null {
  const tokens = args.split(/\s+/).filter(Boolean);
  const quantity = /^\d+$/.test(tokens[0] ?? "") && tokens.length > 2 ? Number(tokens.shift()) : 1;
  const para = tokens.map((t) => t.toLowerCase()).lastIndexOf("para");
  const [item, target] =
    para > 0 ? [tokens.slice(0, para), tokens.slice(para + 1)] : [tokens.slice(0, -1), tokens.slice(-1)];
  if (quantity < 1 || item.length === 0 || target.length === 0) return null;
  return { quantity, item: item.join(" "), target: target.join(" ") };
}

function darCommand(deps: EconomyDeps): Command {
  const usage = "Use `!dar Poção de Cura para Aya` ou `!dar 2 poção aya` (quantidade opcional, antes do item).";
  return {
    name: "dar",
    usage: "!dar [quantidade] <item> para <nome>",
    description: "Seu personagem passa um item da mochila para outro. Precisa do `!eu sou`.",
    example: "!dar 2 poção de cura para aya",
    cooldownMs: 0,
    async run(message, args) {
      const parsed = parseGive(args);
      if (!parsed) {
        await message.reply({ content: usage });
        return;
      }
      const pair = await resolvePair(deps, message, parsed.target, "dar");
      if (!pair) return;
      const { me, target } = pair;
      let result: ItemResult;
      try {
        result = await deps.transferItem(me.id, target.id, parsed.item, parsed.quantity);
      } catch (err) {
        console.error(`Falha ao dar item de ${me.id} para ${target.id}:`, err);
        await message.reply({ content: SAVE_ERROR });
        return;
      }
      const mine = `na mochila de ${safe(me.name)}`;
      switch (result.kind) {
        case "notFound": {
          const hint = result.suggestions.length > 0 ? ` Você quis dizer: ${result.suggestions.map((s) => safe(s)).join(", ")}?` : "";
          await message.reply({ content: `Não encontrei “${safe(parsed.item, 60)}” ${mine}.${hint}` });
          return;
        }
        case "ambiguous":
          await message.reply({ content: `Encontrei vários itens ${mine}: ${result.names.map((n) => `• ${safe(n)}`).join(" ")} — digite o nome completo.` });
          return;
        case "notEnough":
          await message.reply({ content: `${safe(me.name)} só tem ${num(result.have)}× ${safe(result.item.name)}.` });
          return;
        case "full":
          await message.reply({ content: `A mochila de ${safe(target.name)} está cheia (${num(result.capacity)} espaços).` });
          return;
        case "ok": {
          const card: APIEmbed = {
            title: `🎁 ${safe(me.name)} deu ${result.quantity > 1 ? `${num(result.quantity)}× ` : ""}${safe(result.item.name)} para ${safe(target.name)}`,
            color: COLOR,
            ...(result.item.description ? { description: safe(result.item.description) } : {}),
            footer: footer(message),
          };
          await message.reply({ embeds: [card] });
        }
      }
    },
  };
}

/** !pagar e !dar: trocas entre personagens, sempre a partir do personagem da conta. */
export function createEconomyCommands(deps: EconomyDeps): Command[] {
  return [pagarCommand(deps), darCommand(deps)];
}
