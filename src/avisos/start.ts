import type { Client, SendableChannels } from "discord.js";
import { normalizeCharacter, normalizeStatus } from "../characters/kit/lib/normalizeCharacter.js";
import type { CharacterData, CharacterStatus } from "../characters/kit/types/character.js";
import { joinLines } from "../util/text.js";
import { diffCharacter, diffQueda, diffStatus, diffValores } from "./diff.js";
import { db } from "../firebase.js";
import { listenCollection, listenQuery } from "./listen.js";
import { createMissoesAnnouncer, type AceiteBot, type MissaoBot } from "./missoes.js";
import { createPainelAnnouncer } from "./painel.js";
import { createWatcher } from "./watcher.js";

/** Limite de texto de uma mensagem do Discord. */
const MAX_CONTENT = 2000;

type StatusDoc = CharacterStatus & { id: string };

/** O canal, se o bot puder escrever nele; senão explica no console e devolve null. */
async function canalPara(client: Client<true>, channelId: string, oQue: string, variavel: string) {
  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel || !channel.isSendable()) {
    console.error(`${oQue} desligados: não encontrei o canal ${channelId} ou não posso escrever nele. Confira ${variavel} e as permissões do bot.`);
    return null;
  }
  console.log(`${oQue} ligados no canal #${"name" in channel ? channel.name : channelId}.`);
  return channel;
}

/** Envia linhas de texto no canal; sem canal, não envia nada. */
const enviarLinhas = (channel: SendableChannels | null) => (lines: string[]) => {
  if (!channel) return;
  for (const content of joinLines(lines, MAX_CONTENT)) {
    channel.send({ content, allowedMentions: { parse: [] } }).catch((err: unknown) => console.error("Avisos: falha ao enviar:", err));
  }
};

/**
 * Liga os avisos das fichas (nível, conquistas, vida baixa, dano e cura), os de status (aumentos e buffs) e os de quem caiu, cada um no seu canal;
 * devolve a função que desliga, ou null se nenhum canal serve.
 */
export async function startFichas(client: Client<true>, channelId: string, statusChannelId: string, quedasChannelId: string): Promise<(() => void) | null> {
  const channel = await canalPara(client, channelId, "Avisos das fichas", "FICHA_CANAL_ID");
  const statusChannel = await canalPara(client, statusChannelId, "Avisos de status", "STATUS_CANAL_ID");
  const quedasChannel = await canalPara(client, quedasChannelId, "Avisos de queda", "AVISOS_CANAL_ID");
  if (!channel && !statusChannel && !quedasChannel) return null;
  const send = enviarLinhas(channel);

  // Os status ficam em outra coleção, sem o nome: ele vem das fichas.
  const names = new Map<string, string>();
  /** Personagens de jogador: os números dos NPCs são segredo do Mestre. */
  const deJogador = new Set<string>();
  const characters = createWatcher<CharacterData>(diffCharacter, send);
  const quedas = createWatcher<CharacterData>(diffQueda, enviarLinhas(quedasChannel));
  // Dano e cura do Painel do Mestre saem na hora, sem esperar a ficha assentar.
  const painel = createPainelAnnouncer(send);
  const statuses = createWatcher<StatusDoc>((before, after) => {
    const name = names.get(after.id);
    if (!name) return [];
    return [...(deJogador.has(after.id) ? diffValores(name, before, after) : []), ...diffStatus(name, before, after)];
  }, enviarLinhas(statusChannel));

  const stops = [
    listenCollection(
      "characters",
      (id, data) => normalizeCharacter({ ...data, id }),
      (list) => {
        for (const c of list) {
          names.set(c.id, c.name);
          if (c.ownerId) deJogador.add(c.id);
          else deJogador.delete(c.id);
        }
        painel.update(list);
        characters.update(list);
        quedas.update(list);
      },
    ),
    listenCollection("characterStatus", (id, data): StatusDoc => ({ ...normalizeStatus(data), id }), (list) => statuses.update(list)),
  ];
  return () => {
    for (const stop of stops) stop();
    characters.stop();
    quedas.stop();
    statuses.stop();
  };
}

/** Liga os avisos do Mural de Missões; devolve a função que desliga, ou null se o canal não serve. */
export async function startMissoes(client: Client<true>, channelId: string): Promise<(() => void) | null> {
  const channel = await canalPara(client, channelId, "Avisos das missões", "MISSOES_CANAL_ID");
  if (!channel) return null;

  // Missões novas (com as imagens) e quem aceitou; depois de enviar, marca no Grimório.
  const missoes = createMissoesAnnouncer({
    send: async ({ content, embeds, files }) => {
      await channel.send({ content, embeds, files, allowedMentions: { parse: [] } });
    },
    marcarMissoes: async (ids) => {
      const batch = db.batch();
      for (const id of ids) batch.update(db.collection("missoes").doc(id), { anunciada: true });
      await batch.commit();
    },
    marcarAceites: async (ids) => {
      const batch = db.batch();
      for (const { missaoId, characterId } of ids) batch.update(db.doc(`missoes/${missaoId}/aceites/${characterId}`), { anunciado: true });
      await batch.commit();
    },
  });

  const stops = [
    listenCollection(
      "missoes",
      (id, d): MissaoBot => ({
        id,
        titulo: typeof d.titulo === "string" ? d.titulo : "",
        descricao: typeof d.descricao === "string" ? d.descricao : "",
        recompensa: typeof d.recompensa === "string" ? d.recompensa : "",
        dificuldade: typeof d.dificuldade === "number" ? d.dificuldade : 1,
        nivel: typeof d.nivel === "number" ? d.nivel : null,
        contratante: typeof d.contratante === "string" ? d.contratante : "",
        local: typeof d.local === "string" ? d.local : "",
        imagem: typeof d.imagem === "string" ? d.imagem : null,
        anunciada: d.anunciada === true,
      }),
      (list) => missoes.missoes(list),
    ),
    listenQuery(
      "aceites",
      () => db.collectionGroup("aceites"),
      (doc): AceiteBot => ({
        missaoId: doc.ref.parent.parent?.id ?? "",
        characterId: doc.id,
        nome: typeof doc.data().nome === "string" ? doc.data().nome : "",
        anunciado: doc.data().anunciado === true,
      }),
      (list) => missoes.aceites(list),
    ),
  ];
  return () => {
    for (const stop of stops) stop();
  };
}
