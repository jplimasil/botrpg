import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
export function fileMarca(path) {
    return {
        async ler() {
            try {
                const v = JSON.parse(await readFile(path, "utf8"));
                return typeof v.hash === "string" ? v.hash : null;
            }
            catch {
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
