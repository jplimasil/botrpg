import type { APIActionRowComponent, APIButtonComponent, APIEmbed } from "discord.js";

export type ButtonRow = APIActionRowComponent<APIButtonComponent>;

export interface ReplyOptions {
  content?: string;
  embeds?: APIEmbed[];
  files?: { attachment: Buffer; name: string }[];
  components?: ButtonRow[];
  /** Na edição de uma mensagem: anexos antigos que continuam ([] tira todos). */
  attachments?: [];
  /** Resposta que só quem clicou vê (botões). */
  ephemeral?: boolean;
  allowedMentions?: { parse: ("users" | "roles" | "everyone")[]; repliedUser?: boolean };
}

/** Respostas ecoam texto do usuário e nomes vindos do Grimório: nunca podem mencionar ninguém. */
export const NO_MENTIONS = { parse: [], repliedUser: false } satisfies ReplyOptions["allowedMentions"];

/** O mínimo de uma mensagem do discord.js que os comandos usam (facilita os testes). */
export interface MessageLike {
  author: { id: string; bot: boolean; username?: string; displayName?: string };
  /** Membro do servidor (apelido no servidor); ausente em mensagens diretas. */
  member?: { displayName: string } | null;
  content: string;
  channelId: string;
  channel: { sendTyping(): Promise<unknown>; send(options: ReplyOptions): Promise<unknown> };
  reply(options: ReplyOptions): Promise<unknown>;
}

export interface Command {
  name: string;
  /** Outros nomes que chamam o mesmo comando (ex.: !help para !ajuda). */
  aliases?: string[];
  /** Como usar, mostrado no !ajuda (ex.: "!personagem <nome>"). */
  usage: string;
  description: string;
  example: string;
  /** Espera própria entre usos no mesmo canal; 0 desliga (ex.: golpes seguidos em combate). */
  cooldownMs?: number;
  /** Funciona, mas não aparece no !ajuda (há uma forma mais curta de fazer o mesmo). */
  hidden?: boolean;
  run(message: MessageLike, args: string): Promise<void>;
}

const PREFIX = /^!(\S+)(?:\s+([\s\S]*))?$/;

/** Prefixo "!", comandos sem diferenciar maiúsculas e espera por canal (repetições são ignoradas em silêncio). */
export function createRegistry(commands: Command[], opts: { cooldownMs?: number } = {}) {
  const cooldownMs = opts.cooldownMs ?? 3000;
  const byName = new Map(commands.flatMap((c) => [c.name, ...(c.aliases ?? [])].map((n) => [n.toLowerCase(), c] as const)));
  const lastUse = new Map<string, number>();

  async function handle(message: MessageLike): Promise<void> {
    if (message.author.bot) return;
    const match = PREFIX.exec(message.content.trim());
    if (!match) return;
    const command = byName.get(match[1].toLowerCase());
    if (!command) return;
    const wait = command.cooldownMs ?? cooldownMs;
    if (wait > 0) {
      const key = `${command.name}:${message.channelId}`;
      const now = Date.now();
      const last = lastUse.get(key);
      if (last !== undefined && now - last < wait) return;
      lastUse.set(key, now);
    }
    const safe: MessageLike = {
      author: message.author,
      member: message.member,
      content: message.content,
      channelId: message.channelId,
      channel: {
        sendTyping: () => message.channel.sendTyping(),
        send: (options) => message.channel.send({ ...options, allowedMentions: NO_MENTIONS }),
      },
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
