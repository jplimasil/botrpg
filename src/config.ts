export interface Config {
  token: string;
  /** Canal dos avisos das missões e do terminal; sem ele, ficam desligados. */
  avisosChannelId?: string;
  /** Canal dos avisos das fichas; sem FICHA_CANAL_ID, usa o canal dos avisos. */
  fichaChannelId?: string;
  /** Canal das rolagens da aba Dados do site; sem ele, elas não são postadas. */
  dadosChannelId?: string;
  /** Arquivo com o personagem de cada conta do Discord (!eu sou). */
  linksFile: string;
}

export const DEFAULT_LINKS_FILE = "data/vinculos.json";

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const token = (env.DISCORD_TOKEN ?? "").trim();
  if (!token) throw new Error("Defina DISCORD_TOKEN no arquivo .env");
  const avisos = (env.AVISOS_CANAL_ID ?? "").trim();
  if (avisos && !/^\d{17,20}$/.test(avisos)) {
    throw new Error("AVISOS_CANAL_ID deve ser o ID do canal (só números). No Discord: clique com o botão direito no canal → Copiar ID do canal.");
  }
  const ficha = (env.FICHA_CANAL_ID ?? "").trim() || avisos;
  if (ficha && !/^\d{17,20}$/.test(ficha)) throw new Error("FICHA_CANAL_ID deve ser o ID do canal (só números).");
  const dados = (env.DADOS_CANAL_ID ?? "").trim();
  if (dados && !/^\d{17,20}$/.test(dados)) throw new Error("DADOS_CANAL_ID deve ser o ID do canal (só números).");
  const linksFile = (env.VINCULOS_ARQUIVO ?? "").trim() || DEFAULT_LINKS_FILE;
  return {
    token,
    linksFile,
    ...(avisos ? { avisosChannelId: avisos } : {}),
    ...(ficha ? { fichaChannelId: ficha } : {}),
    ...(dados ? { dadosChannelId: dados } : {}),
  };
}
