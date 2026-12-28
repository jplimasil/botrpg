import { linhasRolagem } from "../avisos/dados.js";
import { authorName } from "../commands/hp.js";
import { NO_MENTIONS, type MessageLike } from "../commands/registry.js";
import type { LinkStore } from "../links/store.js";
import { joinLines } from "../util/text.js";
import { MAX_EXPRESSAO, NAO_E_ROLAGEM, rolar } from "./kit/features/dados/rolar.js";

/** O que vai para `rolagens` no Grimório (a data e a marca de origem entram na gravação). */
export interface RolagemNova {
  uid: string;
  autor: string;
  personagemId: string | null;
  personagem: string | null;
  expressao: string;
  resultado: string;
}

interface Deps {
  /** Só este canal rola dados. */
  channelId: string;
  /** Quem é cada conta do Discord (!eu sou). */
  links: LinkStore;
  /** Nome atual do personagem no Grimório; null se a ficha não existe mais. */
  nome(characterId: string): Promise<string | null>;
  gravar(rolagem: RolagemNova): Promise<void>;
}

const MAX_NOME = 120;
const CONTINUA = "\n*…o resto está na aba Dados do site.*";
/** O limite de uma mensagem do Discord, com folga para o aviso de que continua. */
const MAX_CONTENT = 2000 - CONTINUA.length;

/** Rola o que for digitado no canal dos dados ("d20", "4d6kh3 força"), responde ali e guarda na mesa do site. */
export function createDadosDoDiscord({ channelId, links, nome, gravar }: Deps) {
  const personagemDe = async (userId: string): Promise<{ id: string; nome: string } | null> => {
    const link = await links.get(userId).catch((err: unknown) => {
      console.error("Falha ao ler os vínculos:", err);
      return undefined;
    });
    if (!link) return null;
    const atual = await nome(link.characterId).catch((err: unknown) => {
      console.error("Dados: falha ao ler o personagem:", err);
      return link.name ?? null;
    });
    return atual === null ? null : { id: link.characterId, nome: atual };
  };

  return async (message: MessageLike): Promise<void> => {
    if (message.author.bot || message.channelId !== channelId) return;
    const texto = message.content.trim();
    if (!texto || texto.startsWith("!")) return;
    const responder = (content: string) => message.reply({ content, allowedMentions: NO_MENTIONS });

    const r = rolar(texto);
    if ("erro" in r) {
      if (r.erro !== NAO_E_ROLAGEM) await responder(r.erro);
      return;
    }
    const personagem = await personagemDe(message.author.id);
    const rolagem: RolagemNova = {
      uid: `discord:${message.author.id}`,
      autor: authorName(message).slice(0, MAX_NOME),
      personagemId: personagem?.id ?? null,
      personagem: personagem?.nome.slice(0, MAX_NOME) ?? null,
      expressao: texto.slice(0, MAX_EXPRESSAO),
      resultado: r.linhas.join("\n"),
    };
    const [primeira, ...resto] = joinLines(linhasRolagem(rolagem), MAX_CONTENT);
    const [, salvou] = await Promise.allSettled([
      responder(resto.length ? primeira + CONTINUA : primeira).catch((err: unknown) => console.error("Dados: falha ao responder:", err)),
      gravar(rolagem),
    ]);
    if (salvou.status === "rejected") {
      console.error("Dados: falha ao gravar a rolagem:", salvou.reason);
      await responder("⚠️ Essa rolagem não chegou ao site, mas o resultado acima vale.");
    }
  };
}
