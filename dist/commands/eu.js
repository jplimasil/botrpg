import { safe } from "../characters/embeds/format.js";
import { normalize } from "../scenarios/find.js";
import { LINK_HINT, readCharacters, resolveCharacter } from "./personagem.js";
const SAVE_ERROR = "Não consegui guardar agora. Tente de novo em instantes.";
const USAGE = `Use ${LINK_HINT} para ligar sua conta a um personagem, \`!eu\` para ver qual é e \`!eu esquecer\` para desfazer.`;
const FORGET = new Set(["esquecer", "esqueca", "sair", "desvincular"]);
const SHORTCUTS = "`!personagem`, `!status`, `!inventario`, `!magias`, `!meusbuffs`, `!dano 12` e `!cura 12`";
/** !eu sou <nome>: liga a conta do Discord a um personagem, e os comandos passam a funcionar sem o nome. */
export function createEuCommand(deps) {
    const noun = { one: "personagem", many: "personagens", usage: "!eu sou NomeDoPersonagem" };
    return {
        name: "eu",
        usage: "!eu sou <nome>",
        description: "Liga sua conta do Discord ao seu personagem; depois os comandos funcionam sem o nome. `!eu` mostra quem você é e `!eu esquecer` desfaz.",
        example: "!eu sou vagro",
        async run(message, args) {
            const userId = message.author.id;
            const [first = "", ...rest] = args.split(/\s+/);
            const verb = normalize(first);
            if (!args) {
                const link = await deps.links.get(userId).catch(() => undefined);
                if (!link) {
                    await message.reply({ content: `Você ainda não tem personagem. ${USAGE}` });
                    return;
                }
                const list = await readCharacters(deps, message);
                if (!list)
                    return;
                const mine = list.find((c) => c.id === link.characterId);
                await message.reply({
                    content: mine
                        ? `Você é **${safe(mine.name)}**.`
                        : `O seu personagem não está mais no Grimório. Use ${LINK_HINT} de novo.`,
                });
                return;
            }
            if (FORGET.has(verb) && rest.length === 0) {
                try {
                    const had = await deps.links.remove(userId);
                    await message.reply({ content: had ? "Pronto, sua conta não está mais ligada a nenhum personagem." : "Sua conta não estava ligada a nenhum personagem." });
                }
                catch (err) {
                    console.error("Falha ao desfazer vínculo:", err);
                    await message.reply({ content: SAVE_ERROR });
                }
                return;
            }
            if (verb !== "sou") {
                await message.reply({ content: USAGE });
                return;
            }
            const name = rest.join(" ").trim();
            if (!name) {
                await message.reply({ content: `Use ${LINK_HINT}.` });
                return;
            }
            const c = await resolveCharacter(deps, message, name, noun);
            if (!c)
                return;
            try {
                await deps.links.set(userId, {
                    characterId: c.id,
                    name: c.name,
                    user: message.author.username,
                    linkedAt: (deps.now?.() ?? new Date()).toISOString(),
                });
            }
            catch (err) {
                console.error("Falha ao gravar vínculo:", err);
                await message.reply({ content: SAVE_ERROR });
                return;
            }
            await message.reply({ content: `✅ Pronto, agora você é **${safe(c.name)}**. Já pode usar ${SHORTCUTS} sem o nome.` });
        },
    };
}
