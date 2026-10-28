import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

/** Personagem de cada conta do Discord (pelo ID da ficha: renomear o personagem não quebra o vínculo). */
export interface Link {
  characterId: string;
  /** Só para quem abrir o arquivo saber quem é quem. */
  user?: string;
  name?: string;
  linkedAt: string;
}

export interface LinkStore {
  get(userId: string): Promise<Link | undefined>;
  set(userId: string, link: Link): Promise<void>;
  /** Devolve false se a conta não tinha vínculo. */
  remove(userId: string): Promise<boolean>;
}

export function memoryLinkStore(initial: Record<string, Link> = {}): LinkStore {
  const links = new Map(Object.entries(initial));
  return {
    get: async (userId) => links.get(userId),
    set: async (userId, link) => void links.set(userId, link),
    remove: async (userId) => links.delete(userId),
  };
}

/** Vínculos num arquivo JSON, gravado inteiro a cada mudança (arquivo temporário + troca, para nunca ficar pela metade). */
export function fileLinkStore(path: string): LinkStore {
  let cache: Promise<Map<string, Link>> | null = null;
  let queue: Promise<unknown> = Promise.resolve();

  const load = () =>
    (cache ??= readFile(path, "utf8").then(
      (text) => new Map(Object.entries(JSON.parse(text) as Record<string, Link>)),
      (err: NodeJS.ErrnoException) => {
        if (err.code === "ENOENT") return new Map<string, Link>();
        cache = null;
        throw err;
      },
    ));

  /** Uma gravação por vez, na ordem dos pedidos. */
  const write = (change: (links: Map<string, Link>) => boolean): Promise<boolean> => {
    const next = queue.then(async () => {
      const links = await load();
      if (!change(links)) return false;
      try {
        await mkdir(dirname(path), { recursive: true });
        const tmp = `${path}.tmp`;
        await writeFile(tmp, `${JSON.stringify(Object.fromEntries(links), null, 2)}\n`, "utf8");
        await rename(tmp, path);
      } catch (err) {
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
