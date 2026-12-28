/** Respostas ecoam texto do usuário e nomes vindos do Grimório: nunca podem mencionar ninguém. */
export const NO_MENTIONS = { parse: [], repliedUser: false };
const PREFIX = /^!(\S+)(?:\s+([\s\S]*))?$/;
/** Prefixo "!", comandos sem diferenciar maiúsculas e espera por canal (repetições são ignoradas em silêncio). */
export function createRegistry(commands, opts = {}) {
    const cooldownMs = opts.cooldownMs ?? 3000;
    const byName = new Map(commands.flatMap((c) => [c.name, ...(c.aliases ?? [])].map((n) => [n.toLowerCase(), c])));
    const lastUse = new Map();
    async function handle(message) {
        if (message.author.bot)
            return;
        const match = PREFIX.exec(message.content.trim());
        if (!match)
            return;
        const command = byName.get(match[1].toLowerCase());
        if (!command)
            return;
        const wait = command.cooldownMs ?? cooldownMs;
        if (wait > 0) {
            const key = `${command.name}:${message.channelId}`;
            const now = Date.now();
            const last = lastUse.get(key);
            if (last !== undefined && now - last < wait)
                return;
            lastUse.set(key, now);
        }
        const safe = {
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
        }
        catch (err) {
            console.error(`Erro no comando !${command.name}:`, err);
        }
    }
    return { handle };
}
