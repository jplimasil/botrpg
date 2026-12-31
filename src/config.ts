export interface Config {
  token: string;
  /** Canal geral: o que é digitado no terminal, e os avisos que não têm canal próprio. */
  avisosChannelId?: string;
  /** Canal dos avisos das fichas; sem FICHA_CANAL_ID, usa o canal dos avisos. */
  fichaChannelId?: string;
  /** Canal dos avisos de status; sem STATUS_CANAL_ID, usa o das fichas. */
  statusChannelId?: string;
  /** Canal do Mural de Missões; sem MISSOES_CANAL_ID, usa o canal dos avisos. */
  missoesChannelId?: string;
  /** Canal das imagens do !cenario; sem ele, saem onde foram pedidas. */
  cenariosChannelId?: string;
  /** Canal das rolagens da aba Dados do site; sem ele, elas não são postadas. */
  dadosChannelId?: string;
  /** Canal das cópias de segurança; sem ele, o bot não faz cópias. */
  backupChannelId?: string;
  /** Arquivo com o personagem de cada conta do Discord (!eu sou). */
  linksFile: string;
}

export const DEFAULT_LINKS_FILE = "data/vinculos.json";

/** ID de canal opcional; texto que não é um ID vira erro com o nome da variável. */
function canal(env: Record<string, string | undefined>, nome: string): string | undefined {
  const id = (env[nome] ?? "").trim();
  if (!id) return undefined;
  if (!/^\d{17,20}$/.test(id)) {
    throw new Error(`${nome} deve ser o ID do canal (só números). No Discord: clique com o botão direito no canal → Copiar ID do canal.`);
  }
  return id;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const token = (env.DISCORD_TOKEN ?? "").trim();
  if (!token) throw new Error("Defina DISCORD_TOKEN no arquivo .env");
  const linksFile = (env.VINCULOS_ARQUIVO ?? "").trim() || DEFAULT_LINKS_FILE;
  const avisosChannelId = canal(env, "AVISOS_CANAL_ID");
  const fichaChannelId = canal(env, "FICHA_CANAL_ID") ?? avisosChannelId;
  return {
    token,
    linksFile,
    avisosChannelId,
    fichaChannelId,
    statusChannelId: canal(env, "STATUS_CANAL_ID") ?? fichaChannelId,
    missoesChannelId: canal(env, "MISSOES_CANAL_ID") ?? avisosChannelId,
    cenariosChannelId: canal(env, "CENARIOS_CANAL_ID"),
    dadosChannelId: canal(env, "DADOS_CANAL_ID"),
    backupChannelId: canal(env, "BACKUP_CANAL_ID"),
  };
}
