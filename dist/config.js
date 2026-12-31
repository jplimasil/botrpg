export const DEFAULT_LINKS_FILE = "data/vinculos.json";
/** ID de canal opcional; texto que não é um ID vira erro com o nome da variável. */
function canal(env, nome) {
    const id = (env[nome] ?? "").trim();
    if (!id)
        return undefined;
    if (!/^\d{17,20}$/.test(id)) {
        throw new Error(`${nome} deve ser o ID do canal (só números). No Discord: clique com o botão direito no canal → Copiar ID do canal.`);
    }
    return id;
}
export function loadConfig(env = process.env) {
    const token = (env.DISCORD_TOKEN ?? "").trim();
    if (!token)
        throw new Error("Defina DISCORD_TOKEN no arquivo .env");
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
