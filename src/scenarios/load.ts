import { collection, doc, getDocFromServer, getDocsFromServer } from "firebase/firestore";
import { db } from "../firebase.js";
import type { CharacterInfo } from "../render/kit/board/elements/markerUtils.js";
import type { Scenario, ScenarioElement } from "../render/kit/model/types.js";
import { validateElement, validateScenario } from "../render/kit/model/validate.js";
import { toRenderablePortrait } from "../render/portraits.js";
import { withTimeout } from "../util/withTimeout.js";

// Sempre do servidor: sem rede, o cache local vazio viraria "nenhum cenário" em vez de erro.
const TIMEOUT_MS = 10_000;

export interface ScenarioData {
  elements: ScenarioElement[];
  characters: Map<string, CharacterInfo>;
}

export async function listScenarios(): Promise<Scenario[]> {
  const snap = await withTimeout(getDocsFromServer(collection(db, "scenarios")), TIMEOUT_MS);
  const list: Scenario[] = [];
  for (const d of snap.docs) {
    const s = validateScenario(d.data(), d.id);
    if (s) list.push(s);
  }
  return list;
}

async function loadCharacter(id: string): Promise<CharacterInfo | null> {
  const snap = await getDocFromServer(doc(db, "characters", id));
  if (!snap.exists()) return null;
  const data = snap.data() as { name?: unknown; retrato?: unknown };
  const name = typeof data.name === "string" && data.name.trim() ? data.name : "Personagem";
  const retrato = await toRenderablePortrait(typeof data.retrato === "string" ? data.retrato : undefined);
  return { name, retrato };
}

export async function loadScenarioData(scenario: Scenario): Promise<ScenarioData> {
  const work = (async () => {
    const snap = await getDocsFromServer(collection(db, "scenarios", scenario.id, "elements"));
    const elements: ScenarioElement[] = [];
    let invalid = 0;
    for (const d of snap.docs) {
      const el = validateElement({ ...(d.data() as object), id: d.id });
      if (el) elements.push(el);
      else invalid++;
    }
    if (invalid > 0) console.warn(`Cenário ${scenario.id}: ${invalid} elemento(s) inválido(s) ignorado(s).`);

    const ids = new Set<string>();
    for (const el of elements) if (el.type === "marker" && el.characterId) ids.add(el.characterId);
    const characters = new Map<string, CharacterInfo>();
    await Promise.all(
      [...ids].map(async (id) => {
        const c = await loadCharacter(id);
        if (c) characters.set(id, c);
      }),
    );
    return { elements, characters };
  })();
  return withTimeout(work, TIMEOUT_MS);
}
