import type { CharacterInfo } from "../render/kit/board/elements/markerUtils.js";
import type { Scenario, ScenarioElement } from "../render/kit/model/types.js";
import { normalize } from "../scenarios/find.js";
import { relativeTime } from "../util/relativeTime.js";
import { lookup } from "./lookup.js";
import type { Command, MessageLike, ReplyOptions } from "./registry.js";

export interface CenarioDeps {
  list(): Promise<Scenario[]>;
  load(scenario: Scenario): Promise<{ elements: ScenarioElement[]; characters: ReadonlyMap<string, CharacterInfo> }>;
  render(scenario: Scenario, elements: ScenarioElement[], characters: ReadonlyMap<string, CharacterInfo>): Buffer;
  /** Pedidos que podem esperar na fila além do que está sendo desenhado. */
  queueLimit?: number;
  /** Canal onde as imagens são postadas; sem ele, saem onde foram pedidas. */
  canal?: { id: string; send(options: ReplyOptions): Promise<unknown> };
}

const READ_ERROR = "Não consegui ler o Grimório agora. Tente de novo em instantes.";
const BUSY = "Estou ocupado desenhando outros mapas, tente de novo em instantes.";
const NOUN = { one: "cenário", many: "cenários", usage: "!cenario NomeDoCenário" };

function slug(name: string): string {
  return normalize(name).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "cenario";
}

function summary(s: Scenario, count: number): string {
  const parts = [`🗺️ **${s.name}**`, `${s.grid.cols}×${s.grid.rows}`, `${count} ${count === 1 ? "elemento" : "elementos"}`];
  if (s.updatedAt) parts.push(`atualizado ${relativeTime(s.updatedAt)}`);
  return parts.join(" · ");
}

export function createCenarioCommand(deps: CenarioDeps): Command {
  const queueLimit = deps.queueLimit ?? 5;
  let chain: Promise<unknown> = Promise.resolve();
  let waiting = 0;

  /** Uma renderização por vez; recusa quando já há `queueLimit` pedidos esperando. */
  function enqueue<T>(job: () => Promise<T>): Promise<T> | null {
    if (waiting >= queueLimit) return null;
    waiting++;
    const run = chain.then(() => {
      waiting--;
      return job();
    });
    chain = run.catch(() => undefined);
    return run;
  }

  /** Posta no canal dos cenários e diz onde está; sem esse canal (ou se ele falhar), responde ali mesmo. */
  async function entregar(message: MessageLike, nome: string, imagem: ReplyOptions): Promise<void> {
    const { canal } = deps;
    if (canal && canal.id !== message.channelId) {
      try {
        await canal.send(imagem);
      } catch (err) {
        console.error("Não consegui postar no canal dos cenários (confira CENARIOS_CANAL_ID e as permissões do bot):", err);
        await message.reply(imagem);
        return;
      }
      await message.reply({ content: `🗺️ **${nome}** está em <#${canal.id}>.` });
      return;
    }
    await message.reply(imagem);
  }

  async function run(message: MessageLike, args: string): Promise<void> {
    if (!args) {
      await message.reply({ content: "Use `!cenario NomeDoCenário`." });
      return;
    }
    let scenarios: Scenario[];
    try {
      scenarios = await deps.list();
    } catch (err) {
      console.error("Falha ao listar cenários:", err);
      await message.reply({ content: READ_ERROR });
      return;
    }

    const found = lookup(scenarios, args, NOUN);
    if (found.kind === "reply") {
      await message.reply({ content: found.content });
      return;
    }

    const scenario = found.item;
    const job = enqueue(async () => {
      await message.channel.sendTyping().catch(() => undefined);
      const { elements, characters } = await deps.load(scenario);
      const png = deps.render(scenario, elements, characters);
      return { png, count: elements.length };
    });
    if (!job) {
      await message.reply({ content: BUSY });
      return;
    }
    try {
      const { png, count } = await job;
      await entregar(message, scenario.name, {
        content: summary(scenario, count),
        files: [{ attachment: png, name: `cenario-${slug(scenario.name)}.png` }],
      });
    } catch (err) {
      console.error(`Falha ao desenhar o cenário ${scenario.id}:`, err);
      await message.reply({ content: READ_ERROR });
    }
  }

  return {
    name: "cenario",
    usage: "!cenario <nome>",
    description: "Imagem do cenário tático como ele está agora no Grimório.",
    example: "!cenario floresta sombria",
    run,
  };
}
