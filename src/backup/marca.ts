import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

/** Lembra a última cópia enviada, para não mandar outra igual quando o bot reinicia. */
export interface Marca {
  ler(): Promise<string | null>;
  gravar(hash: string): Promise<void>;
}

export function fileMarca(path: string): Marca {
  return {
    async ler() {
      try {
        const v = JSON.parse(await readFile(path, "utf8")) as { hash?: unknown };
        return typeof v.hash === "string" ? v.hash : null;
      } catch {
        // Sem arquivo ou ilegível: no pior caso sai uma cópia repetida.
        return null;
      }
    },
    async gravar(hash) {
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, `${JSON.stringify({ hash })}\n`, "utf8");
    },
  };
}
