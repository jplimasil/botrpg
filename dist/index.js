import "dotenv/config";
import { Client, Events, GatewayIntentBits, MessageFlags } from "discord.js";
import { startFichas, startMissoes } from "./avisos/start.js";
import { startDados } from "./avisos/startDados.js";
import { listCharacters, loadStatus } from "./characters/load.js";
import { createBackup } from "./backup/backup.js";
import { startBackup } from "./backup/start.js";
import { lerBanco } from "./backup/ler.js";
import { fileMarca } from "./backup/marca.js";
import { createBackupCommand } from "./commands/backup.js";
import { createAjudaCommand } from "./commands/ajuda.js";
import { createBuffsCommand } from "./commands/buffs.js";
import { createCenarioCommand } from "./commands/cenario.js";
import { createEconomyCommands } from "./commands/economia.js";
import { createEuCommand } from "./commands/eu.js";
import { applyHp, applyResource } from "./combat/hp.js";
import { createHpCommands, createResourceCommands } from "./commands/hp.js";
import { createCharacterButtons, createCharacterCommands } from "./commands/personagem.js";
import { createRankingCommand } from "./commands/ranking.js";
import { createRegistry, NO_MENTIONS } from "./commands/registry.js";
import { loadConfig } from "./config.js";
import { createDadosDoDiscord } from "./dados/discord.js";
import { gravarRolagem, nomeDoPersonagem } from "./dados/grimorio.js";
import { transferCoins, transferItem } from "./economy/transfer.js";
import { fileLinkStore } from "./links/store.js";
import { portraitPng } from "./render/portraits.js";
import { renderScenario } from "./render/renderScenario.js";
import { listScenarios, loadScenarioData } from "./scenarios/load.js";
import { startTerminal } from "./terminal/falar.js";
let config;
try {
    config = loadConfig();
}
catch (err) {
    console.error(err.message);
    process.exit(1);
}
const links = fileLinkStore(config.linksFile);
const characterDeps = { list: listCharacters, loadStatus, portrait: portraitPng, links };
const characterButtons = createCharacterButtons(characterDeps);
/** Onde o !cenario posta as imagens; o canal só é buscado na hora, com o bot já conectado. */
function canalDosCenarios(id) {
    if (!id)
        return undefined;
    return {
        id,
        send: async (options) => {
            const channel = await client.channels.fetch(id);
            if (!channel?.isSendable())
                throw new Error(`não posso escrever no canal ${id}`);
            const { ephemeral: _, ...o } = options;
            return channel.send({ ...o, allowedMentions: NO_MENTIONS });
        },
    };
}
const backup = config.backupChannelId
    ? createBackup({
        ler: lerBanco,
        marca: fileMarca("data/backup.json"),
        enviar: async (msg) => {
            const channel = await client.channels.fetch(config.backupChannelId);
            if (!channel?.isSendable())
                throw new Error("não posso escrever no canal de BACKUP_CANAL_ID");
            await channel.send({ ...msg, allowedMentions: NO_MENTIONS });
        },
    })
    : null;
const commands = [
    createEuCommand({ list: listCharacters, links }),
    ...createCharacterCommands(characterDeps),
    ...createHpCommands({ list: listCharacters, applyHp, portrait: portraitPng, links }),
    ...createResourceCommands({ list: listCharacters, applyResource, portrait: portraitPng, links }),
    ...createEconomyCommands({ list: listCharacters, links, transferCoins, transferItem }),
    createRankingCommand({ list: listCharacters }),
    createCenarioCommand({ list: listScenarios, load: loadScenarioData, render: renderScenario, canal: canalDosCenarios(config.cenariosChannelId) }),
    createBuffsCommand(),
    ...(backup ? [createBackupCommand(backup)] : []),
];
commands.push(createAjudaCommand(commands));
const registry = createRegistry(commands);
const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
});
client.once(Events.ClientReady, (c) => {
    console.log(`Bot conectado como ${c.user.tag}`);
    if (config.dadosChannelId)
        void startDados(c, config.dadosChannelId);
    const { avisosChannelId, fichaChannelId, statusChannelId, missoesChannelId } = config;
    const fichas = fichaChannelId ?? statusChannelId;
    if (fichas)
        void startFichas(c, fichas, statusChannelId ?? fichas, avisosChannelId ?? fichas);
    else
        console.log("Avisos das fichas desligados (defina FICHA_CANAL_ID no .env para ligar).");
    if (missoesChannelId)
        void startMissoes(c, missoesChannelId);
    else
        console.log("Avisos das missões desligados (defina MISSOES_CANAL_ID no .env para ligar).");
    if (backup)
        startBackup(backup);
    else
        console.log("Cópias de segurança desligadas (defina BACKUP_CANAL_ID no .env para ligar).");
    if (avisosChannelId)
        void startTerminalChannel(c, avisosChannelId);
});
/** O que for digitado no terminal do bot vai para o canal dos avisos. */
async function startTerminalChannel(c, channelId) {
    if (!process.stdin.isTTY)
        return; // rodando sem terminal (ex.: Docker em segundo plano)
    const channel = await c.channels.fetch(channelId).catch(() => null);
    if (!channel || !channel.isSendable())
        return; // startAvisos já explica o problema
    startTerminal({
        input: process.stdin,
        send: (content) => channel.send({ content, allowedMentions: { parse: [] } }),
    });
    console.log("Digite uma mensagem aqui e aperte Enter para o bot enviar no canal.");
}
const dadosDoDiscord = config.dadosChannelId === undefined
    ? null
    : createDadosDoDiscord({ channelId: config.dadosChannelId, links, nome: nomeDoPersonagem, gravar: gravarRolagem });
client.on(Events.MessageCreate, (message) => {
    void registry.handle(message);
    void dadosDoDiscord?.(message).catch((err) => console.error("Erro ao rolar os dados:", err));
});
/** Respostas de botão nunca mencionam ninguém; "só para quem clicou" vira a flag do Discord. */
const forButton = ({ ephemeral, ...o }) => ({
    ...o,
    allowedMentions: NO_MENTIONS,
    ...(ephemeral ? { flags: MessageFlags.Ephemeral } : {}),
});
client.on(Events.InteractionCreate, (interaction) => {
    if (!interaction.isButton())
        return;
    void characterButtons({
        customId: interaction.customId,
        deferUpdate: () => interaction.deferUpdate(),
        editReply: ({ ephemeral: _, ...o }) => interaction.editReply({ ...o, allowedMentions: NO_MENTIONS }),
        followUp: (o) => interaction.followUp(forButton(o)),
    }).catch((err) => console.error("Erro no botão:", err));
});
client.login(config.token).catch((err) => {
    const msg = String(err?.message ?? err);
    if (/disallowed intents/i.test(msg)) {
        console.error("O Discord recusou a conexão: ative a opção \"Message Content Intent\" em Discord Developer Portal → seu app → Bot.");
    }
    else if (/token/i.test(msg)) {
        console.error("Token inválido. Gere um novo em Discord Developer Portal → Bot → Reset Token e atualize o arquivo .env.");
    }
    else {
        console.error("Não consegui conectar ao Discord:", msg);
    }
    process.exit(1);
});
