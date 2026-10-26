import type { CharacterInfo } from "../render/kit/board/elements/markerUtils.js";
import type { Scenario, ScenarioElement } from "../render/kit/model/types.js";
import { findScenario, normalize } from "../scenarios/find.js";
import { relativeTime } from "../util/relativeTime.js";
import type { Command, MessageLike } from "./registry.js";

export interface CenarioDeps {
  list(): Promise<Scenario[]>;
  load(scenario: Scenario): Promise<{ elements: ScenarioElement[]; characters: ReadonlyMap<string, CharacterInfo> }>;
  render(scenario: Scenario, elements: ScenarioElement[], characters: ReadonlyMap<string, CharacterInfo>): Buffer;
  /** Pedidos que podem esperar na fila além do que está sendo desenhado. */
  queueLimit?: number;
}

const READ_ERROR = "Não consegui ler o Grimório agora. Tente de novo em instantes.";
const BUSY = "Estou ocupado desenhando outros mapas, tente de novo em instantes.";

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

    const found = findScenario(scenarios, args);
    if (found.kind === "empty") {
      await message.reply({ content: "Use `!cenario NomeDoCenário`." });
      return;
    }
    if (found.kind === "ambiguous") {
      const names = found.items.map((s) => `• ${s.name}`).join(" ");
      await message.reply({ content: `Encontrei vários cenários: ${names} — digite o nome completo.` });
      return;
    }
    if (found.kind === "notFound") {
      const hint = found.suggestions.length > 0 ? ` Você quis dizer: ${found.suggestions.map((s) => s.name).join(", ")}?` : "";
      await message.reply({ content: `Não encontrei nenhum cenário com “${args}”.${hint}` });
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
      await message.reply({ content: summary(scenario, count), files: [{ attachment: png, name: `cenario-${slug(scenario.name)}.png` }] });
    } catch (err) {
      console.error(`Falha ao desenhar o cenário ${scenario.id}:`, err);
      await message.reply({ content: READ_ERROR });
    }
  }

  return { name: "cenario", run };
}
