import type { Client } from "discord.js";
import { normalizeCharacter, normalizeStatus } from "../characters/kit/lib/normalizeCharacter.js";
import type { CharacterData, CharacterStatus } from "../characters/kit/types/character.js";
import { joinLines } from "../util/text.js";
import { diffCharacter, diffStatus } from "./diff.js";
import { listenCollection } from "./listen.js";
import { createPainelAnnouncer } from "./painel.js";
import { createWatcher } from "./watcher.js";

/** Limite de texto de uma mensagem do Discord. */
const MAX_CONTENT = 2000;

type StatusDoc = CharacterStatus & { id: string };

/** Liga os avisos automáticos no canal; devolve a função que desliga, ou null se o canal não serve. */
export async function startAvisos(client: Client<true>, channelId: string): Promise<(() => void) | null> {
  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel || !channel.isSendable()) {
    console.error(`Avisos desligados: não encontrei o canal ${channelId} ou não posso escrever nele. Confira AVISOS_CANAL_ID e as permissões do bot.`);
    return null;
  }
  const send = (lines: string[]) => {
    for (const content of joinLines(lines, MAX_CONTENT)) {
      channel.send({ content, allowedMentions: { parse: [] } }).catch((err: unknown) => console.error("Avisos: falha ao enviar:", err));
    }
  };

  // Os status ficam em outra coleção, sem o nome: ele vem das fichas.
  const names = new Map<string, string>();
  const characters = createWatcher<CharacterData>(diffCharacter, send);
  // Dano e cura do Painel do Mestre saem na hora, sem esperar a ficha assentar.
  const painel = createPainelAnnouncer(send);
  const statuses = createWatcher<StatusDoc>((before, after) => {
    const name = names.get(after.id);
    return name ? diffStatus(name, before, after) : [];
  }, send);

  const stops = [
    listenCollection(
      "characters",
      (id, data) => normalizeCharacter({ ...data, id }),
      (list) => {
        for (const c of list) names.set(c.id, c.name);
        painel.update(list);
        characters.update(list);
      },
    ),
    listenCollection("characterStatus", (id, data): StatusDoc => ({ ...normalizeStatus(data), id }), (list) => statuses.update(list)),
  ];
  console.log(`Avisos automáticos ligados no canal #${"name" in channel ? channel.name : channelId}.`);
  return () => {
    for (const stop of stops) stop();
    characters.stop();
    statuses.stop();
  };
}
