export interface ReplyOptions {
  content: string;
  files?: { attachment: Buffer; name: string }[];
  allowedMentions?: { parse: ("users" | "roles" | "everyone")[]; repliedUser?: boolean };
}

/** Respostas ecoam texto do usuário e nomes de cenários: nunca podem mencionar ninguém. */
const NO_MENTIONS = { parse: [], repliedUser: false } satisfies ReplyOptions["allowedMentions"];

/** O mínimo de uma mensagem do discord.js que os comandos usam (facilita os testes). */
export interface MessageLike {
  author: { bot: boolean };
  content: string;
  channelId: string;
  channel: { sendTyping(): Promise<unknown> };
  reply(options: ReplyOptions): Promise<unknown>;
}

export interface Command {
  name: string;
  run(message: MessageLike, args: string): Promise<void>;
}

const PREFIX = /^!(\S+)(?:\s+([\s\S]*))?$/;

/** Prefixo "!", comandos sem diferenciar maiúsculas e espera por canal (repetições são ignoradas em silêncio). */
export function createRegistry(commands: Command[], opts: { cooldownMs?: number } = {}) {
  const cooldownMs = opts.cooldownMs ?? 3000;
  const byName = new Map(commands.map((c) => [c.name.toLowerCase(), c]));
  const lastUse = new Map<string, number>();

  async function handle(message: MessageLike): Promise<void> {
    if (message.author.bot) return;
    const match = PREFIX.exec(message.content.trim());
    if (!match) return;
    const command = byName.get(match[1].toLowerCase());
    if (!command) return;
    const key = `${command.name}:${message.channelId}`;
    const now = Date.now();
    const last = lastUse.get(key);
    if (last !== undefined && now - last < cooldownMs) return;
    lastUse.set(key, now);
    const safe: MessageLike = {
      author: message.author,
      content: message.content,
      channelId: message.channelId,
      channel: message.channel,
      reply: (options) => message.reply({ ...options, allowedMentions: NO_MENTIONS }),
    };
    try {
      await command.run(safe, (match[2] ?? "").trim());
    } catch (err) {
      console.error(`Erro no comando !${command.name}:`, err);
    }
  }

  return { handle };
}
