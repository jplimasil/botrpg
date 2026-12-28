import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
export function memoryLinkStore(initial = {}) {
    const links = new Map(Object.entries(initial));
    return {
        get: async (userId) => links.get(userId),
        set: async (userId, link) => void links.set(userId, link),
        remove: async (userId) => links.delete(userId),
    };
}
/** Vínculos num arquivo JSON, gravado inteiro a cada mudança (arquivo temporário + troca, para nunca ficar pela metade). */
export function fileLinkStore(path) {
    let cache = null;
    let queue = Promise.resolve();
    const load = () => (cache ??= readFile(path, "utf8").then((text) => new Map(Object.entries(JSON.parse(text))), (err) => {
        if (err.code === "ENOENT")
            return new Map();
        cache = null;
        throw err;
    }));
    /** Uma gravação por vez, na ordem dos pedidos. */
    const write = (change) => {
        const next = queue.then(async () => {
            const links = await load();
            if (!change(links))
                return false;
            try {
                await mkdir(dirname(path), { recursive: true });
                const tmp = `${path}.tmp`;
                await writeFile(tmp, `${JSON.stringify(Object.fromEntries(links), null, 2)}\n`, "utf8");
                await rename(tmp, path);
            }
            catch (err) {
                // A memória já mudou mas o disco não: relê o arquivo na próxima vez.
                cache = null;
                throw err;
            }
            return true;
        });
        queue = next.catch(() => undefined);
        return next;
    };
    return {
        get: async (userId) => (await load()).get(userId),
        set: async (userId, link) => void (await write((links) => (links.set(userId, link), true))),
        remove: (userId) => write((links) => links.delete(userId)),
    };
}
