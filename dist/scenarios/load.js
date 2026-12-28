import { db } from "../firebase.js";
import { validateElement, validateScenario } from "../render/kit/model/validate.js";
import { toRenderablePortrait } from "../render/portraits.js";
import { withTimeout } from "../util/withTimeout.js";
// O Admin SDK sempre lê do servidor: sem rede, a leitura falha (nunca vira "nenhum cenário").
const TIMEOUT_MS = 10_000;
export async function listScenarios() {
    const snap = await withTimeout(db.collection("scenarios").get(), TIMEOUT_MS);
    const list = [];
    for (const d of snap.docs) {
        const s = validateScenario(d.data(), d.id);
        if (s)
            list.push(s);
    }
    return list;
}
async function loadCharacter(id) {
    const snap = await db.doc(`characters/${id}`).get();
    if (!snap.exists)
        return null;
    const data = snap.data();
    const name = typeof data.name === "string" && data.name.trim() ? data.name : "Personagem";
    const retrato = await toRenderablePortrait(typeof data.retrato === "string" ? data.retrato : undefined);
    return { name, retrato };
}
export async function loadScenarioData(scenario) {
    const work = (async () => {
        const snap = await db.collection(`scenarios/${scenario.id}/elements`).get();
        const elements = [];
        let invalid = 0;
        for (const d of snap.docs) {
            const el = validateElement({ ...d.data(), id: d.id });
            if (el)
                elements.push(el);
            else
                invalid++;
        }
        if (invalid > 0)
            console.warn(`Cenário ${scenario.id}: ${invalid} elemento(s) inválido(s) ignorado(s).`);
        const ids = new Set();
        for (const el of elements)
            if (el.type === "marker" && el.characterId)
                ids.add(el.characterId);
        const characters = new Map();
        await Promise.all([...ids].map(async (id) => {
            const c = await loadCharacter(id);
            if (c)
                characters.set(id, c);
        }));
        return { elements, characters };
    })();
    return withTimeout(work, TIMEOUT_MS);
}
