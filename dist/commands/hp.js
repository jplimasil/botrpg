import { num, safe } from "../characters/embeds/format.js";
import { hpCard } from "../combat/card.js";
import { rollExpression, splitNameAndValue } from "../combat/dice.js";
import { LINK_HINT, PORTRAIT_FILE, resolveCharacter } from "./personagem.js";
const SAVE_ERROR = "Não consegui salvar no Grimório agora. Nada foi alterado.";
const TOO_BIG = "Valor grande demais: até 100 dados, 1.000.000 faces e 1.000.000.000 por número.";
const SPECS = {
    dano: { description: "Aplica dano na vida de um personagem (número ou dados).", example: "!dano vagro 2d6+3", sign: -1 },
    cura: { description: "Cura a vida de um personagem (número ou dados).", example: "!cura aya 15", sign: 1 },
};
export const authorName = (m) => m.member?.displayName ?? m.author.displayName ?? m.author.username ?? "alguém";
function hpCommand(kind, deps) {
    const spec = SPECS[kind];
    const usage = `Use \`!${kind} NomeDoPersonagem 12\` ou \`!${kind} NomeDoPersonagem 2d6+3\`` +
        (deps.links ? ` (com ${LINK_HINT}, só \`!${kind} 12\` vale para o seu personagem).` : ".");
    const noun = { one: "personagem", many: "personagens", usage: `!${kind} NomeDoPersonagem 12` };
    return {
        name: kind,
        usage: deps.links ? `!${kind} [nome] <valor>` : `!${kind} <nome> <valor>`,
        description: spec.description,
        example: spec.example,
        // Em combate, golpes seguidos no mesmo canal não podem ser ignorados.
        cooldownMs: 0,
        async run(message, args) {
            // Só o valor (ex.: `!dano 2d6+3`): o personagem vinculado à conta.
            const onlyValue = args.replace(/\s*([+-])\s*/g, "$1").trim();
            const split = splitNameAndValue(args) ?? (deps.links && onlyValue && !/\s/.test(onlyValue) ? { name: "", value: onlyValue } : null);
            const roll = split ? rollExpression(split.value, deps.random) : { kind: "invalid" };
            if (!split || roll.kind === "invalid") {
                await message.reply({ content: usage });
                return;
            }
            if (roll.kind === "tooBig") {
                await message.reply({ content: TOO_BIG });
                return;
            }
            if (roll.total <= 0) {
                await message.reply({ content: `O valor precisa ser maior que zero (deu ${num(roll.total)}).` });
                return;
            }
            const c = await resolveCharacter(deps, message, split.name, noun);
            if (!c)
                return;
            if (kind === "cura" && c.hp.current >= c.hp.max) {
                await message.reply({ content: `${safe(c.name)} já está com a vida cheia.` });
                return;
            }
            let change;
            try {
                change = await deps.applyHp(c.id, spec.sign * roll.total);
            }
            catch (err) {
                console.error(`Falha ao aplicar !${kind} em ${c.id}:`, err);
                await message.reply({ content: SAVE_ERROR });
                return;
            }
            const png = await deps.portrait(c.retrato).catch(() => undefined);
            const card = hpCard({
                kind,
                name: c.name,
                change,
                amount: roll.total,
                line: roll.line,
                author: authorName(message),
                thumbnail: png ? `attachment://${PORTRAIT_FILE}` : undefined,
            });
            await message.reply({ embeds: [card], ...(png ? { files: [{ attachment: png, name: PORTRAIT_FILE }] } : {}) });
        },
    };
}
/** !dano e !cura: alteram a vida no Grimório (o site mostra a mudança na hora). */
export function createHpCommands(deps) {
    return [hpCommand("dano", deps), hpCommand("cura", deps)];
}
