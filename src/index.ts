import "dotenv/config";
import { Client, Events, GatewayIntentBits } from "discord.js";
import { listCharacters, loadStatus } from "./characters/load.js";
import { createAjudaCommand } from "./commands/ajuda.js";
import { createCenarioCommand } from "./commands/cenario.js";
import { applyHp } from "./combat/hp.js";
import { createHpCommands } from "./commands/hp.js";
import { createCharacterCommands } from "./commands/personagem.js";
import { createRegistry, type Command } from "./commands/registry.js";
import { loadConfig } from "./config.js";
import { portraitPng } from "./render/portraits.js";
import { renderScenario } from "./render/renderScenario.js";
import { listScenarios, loadScenarioData } from "./scenarios/load.js";

let token: string;
try {
  token = loadConfig().token;
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}

const commands: Command[] = [
  ...createCharacterCommands({ list: listCharacters, loadStatus, portrait: portraitPng }),
  ...createHpCommands({ list: listCharacters, applyHp, portrait: portraitPng }),
  createCenarioCommand({ list: listScenarios, load: loadScenarioData, render: renderScenario }),
];
commands.push(createAjudaCommand(commands));
const registry = createRegistry(commands);

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
});

client.once(Events.ClientReady, (c) => {
  console.log(`Bot conectado como ${c.user.tag}`);
});

client.on(Events.MessageCreate, (message) => {
  void registry.handle(message);
});

client.login(token).catch((err: unknown) => {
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
