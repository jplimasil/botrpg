import "dotenv/config";
import { Client, Events, GatewayIntentBits, MessageFlags } from "discord.js";
import { startFichas, startMissoes } from "./avisos/start.js";
import { startDados } from "./avisos/startDados.js";
import { listCharacters, loadStatus } from "./characters/load.js";
import { createAjudaCommand } from "./commands/ajuda.js";
import { createBuffsCommand } from "./commands/buffs.js";
import { createCenarioCommand } from "./commands/cenario.js";
import { createEconomyCommands } from "./commands/economia.js";
import { createEuCommand } from "./commands/eu.js";
import { applyHp } from "./combat/hp.js";
import { createHpCommands } from "./commands/hp.js";
import { createCharacterButtons, createCharacterCommands } from "./commands/personagem.js";
import { createRankingCommand } from "./commands/ranking.js";
import { createRegistry, NO_MENTIONS, type Command, type ReplyOptions } from "./commands/registry.js";
import { loadConfig, type Config } from "./config.js";
import { createDadosDoDiscord } from "./dados/discord.js";
import { gravarRolagem, nomeDoPersonagem } from "./dados/grimorio.js";
import { transferCoins, transferItem } from "./economy/transfer.js";
import { fileLinkStore } from "./links/store.js";
import { portraitPng } from "./render/portraits.js";
import { renderScenario } from "./render/renderScenario.js";
import { listScenarios, loadScenarioData } from "./scenarios/load.js";
import { startTerminal } from "./terminal/falar.js";

let config: Config;
try {
  config = loadConfig();
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}

const links = fileLinkStore(config.linksFile);

const characterDeps = { list: listCharacters, loadStatus, portrait: portraitPng, links };
const characterButtons = createCharacterButtons(characterDeps);

const commands: Command[] = [
  createEuCommand({ list: listCharacters, links }),
  ...createCharacterCommands(characterDeps),
  ...createHpCommands({ list: listCharacters, applyHp, portrait: portraitPng, links }),
  ...createEconomyCommands({ list: listCharacters, links, transferCoins, transferItem }),
  createRankingCommand({ list: listCharacters }),
  createCenarioCommand({ list: listScenarios, load: loadScenarioData, render: renderScenario }),
  createBuffsCommand(),
];
commands.push(createAjudaCommand(commands));
const registry = createRegistry(commands);

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
});

client.once(Events.ClientReady, (c) => {
  console.log(`Bot conectado como ${c.user.tag}`);
  if (config.dadosChannelId) void startDados(c, config.dadosChannelId);
  if (config.fichaChannelId) void startFichas(c, config.fichaChannelId);
  if (config.avisosChannelId) {
    void startMissoes(c, config.avisosChannelId);
    void startTerminalChannel(c, config.avisosChannelId);
  } else {
    console.log("Avisos das missões desligados (defina AVISOS_CANAL_ID no .env para ligar).");
  }
});

/** O que for digitado no terminal do bot vai para o canal dos avisos. */
async function startTerminalChannel(c: Client<true>, channelId: string) {
  if (!process.stdin.isTTY) return; // rodando sem terminal (ex.: Docker em segundo plano)
  const channel = await c.channels.fetch(channelId).catch(() => null);
  if (!channel || !channel.isSendable()) return; // startAvisos já explica o problema
  startTerminal({
    input: process.stdin,
    send: (content) => channel.send({ content, allowedMentions: { parse: [] } }),
  });
  console.log("Digite uma mensagem aqui e aperte Enter para o bot enviar no canal.");
}

const dadosDoDiscord =
  config.dadosChannelId === undefined
    ? null
    : createDadosDoDiscord({ channelId: config.dadosChannelId, links, nome: nomeDoPersonagem, gravar: gravarRolagem });

client.on(Events.MessageCreate, (message) => {
  void registry.handle(message);
  void dadosDoDiscord?.(message).catch((err: unknown) => console.error("Erro ao rolar os dados:", err));
});

/** Respostas de botão nunca mencionam ninguém; "só para quem clicou" vira a flag do Discord. */
const forButton = ({ ephemeral, ...o }: ReplyOptions) => ({
  ...o,
  allowedMentions: NO_MENTIONS,
  ...(ephemeral ? { flags: MessageFlags.Ephemeral as const } : {}),
});

client.on(Events.InteractionCreate, (interaction) => {
  if (!interaction.isButton()) return;
  void characterButtons({
    customId: interaction.customId,
    deferUpdate: () => interaction.deferUpdate(),
    editReply: ({ ephemeral: _, ...o }) => interaction.editReply({ ...o, allowedMentions: NO_MENTIONS }),
    followUp: (o) => interaction.followUp(forButton(o)),
  }).catch((err: unknown) => console.error("Erro no botão:", err));
});

client.login(config.token).catch((err: unknown) => {
  const msg = String((err as Error)?.message ?? err);
  if (/disallowed intents/i.test(msg)) {
    console.error("O Discord recusou a conexão: ative a opção \"Message Content Intent\" em Discord Developer Portal → seu app → Bot.");
  } else if (/token/i.test(msg)) {
    console.error("Token inválido. Gere um novo em Discord Developer Portal → Bot → Reset Token e atualize o arquivo .env.");
  } else {
    console.error("Não consegui conectar ao Discord:", msg);
  }
  process.exit(1);
});
