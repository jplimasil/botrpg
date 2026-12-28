import type { Client } from "discord.js";
import { db } from "../firebase.js";
import { joinLines } from "../util/text.js";
import { createDadosAnnouncer, type RolagemBot } from "./dados.js";
import { listenQuery } from "./listen.js";

const MAX_CONTENT = 2000;
const ULTIMAS = 50;

/** Liga as rolagens do site no canal; devolve a função que desliga, ou null se o canal não serve. */
export async function startDados(client: Client<true>, channelId: string): Promise<(() => void) | null> {
  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel || !channel.isSendable()) {
    console.error(`Dados desligados: não encontrei o canal ${channelId} ou não posso escrever nele. Confira DADOS_CANAL_ID e as permissões do bot.`);
    return null;
  }
  const anuncio = createDadosAnnouncer((lines) => {
    for (const content of joinLines(lines, MAX_CONTENT)) {
      channel.send({ content, allowedMentions: { parse: [] } }).catch((err: unknown) => console.error("Dados: falha ao enviar:", err));
    }
  });
  console.log(`Rolagens do site ligadas no canal #${"name" in channel ? channel.name : channelId}.`);
  return listenQuery(
    "rolagens",
    () => db.collection("rolagens").orderBy("criadoEm", "desc").limit(ULTIMAS),
    (doc): RolagemBot => {
      const d = doc.data();
      return {
        id: doc.id,
        autor: typeof d.autor === "string" ? d.autor : "",
        personagem: typeof d.personagem === "string" ? d.personagem : null,
        resultado: typeof d.resultado === "string" ? d.resultado : "",
        criadoEm: d.criadoEm?.toMillis?.() ?? 0,
        doDiscord: d.origem === "discord",
      };
    },
    (lista) => anuncio.update(lista),
  );
}
