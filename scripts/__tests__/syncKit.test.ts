import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { syncGroups } from "../syncKit.mjs";

let dir: string;
const put = (rel: string, body: string) => {
  const p = join(dir, "grimorio", "src", rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, body);
};
const read = (rel: string) => readFileSync(join(dir, "bot", rel), "utf8");

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "synckit-"));
  put("types/character.ts", "export interface Resource { current: number }\n");
  put("lib/resources.ts", 'import type { Resource } from "@/types/character";\nexport const x = 1;\n');
  put("lib/defaults.ts", 'import { v4 } from "uuid";\nimport type { Resource } from "@/types/character";\nimport { x } from "./resources";\n');
  put("features/scenario/model/types.ts", "export type A = 1;\n");
  put("features/scenario/model/validate.ts", 'import type { A } from "./types";\n');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const run = (groups: Parameters<typeof syncGroups>[0]["groups"]) =>
  syncGroups({ grimorioSrc: join(dir, "grimorio", "src"), botRoot: join(dir, "bot"), groups, log: () => undefined });

describe("syncGroups", () => {
  it("copia cada grupo, reescreve @/ para relativo e acrescenta .js", () => {
    run([
      { from: "features/scenario", to: "src/render/kit", files: ["model/types.ts", "model/validate.ts"] },
      { from: "", to: "src/characters/kit", files: ["types/character.ts", "lib/resources.ts", "lib/defaults.ts"] },
    ]);
    expect(read("src/render/kit/model/validate.ts")).toContain('from "./types.js"');
    const defaults = read("src/characters/kit/lib/defaults.ts");
    expect(defaults).toContain('from "../types/character.js"');
    expect(defaults).toContain('from "./resources.js"');
    expect(defaults).toContain('from "uuid"');
    expect(defaults.split("\n")[0]).toMatch(/^\/\/ Copiado de necromancer-interactive-grimoire \(src\/lib\/defaults\.ts\)/);
  });

  it("falha com mensagem clara quando um @/ aponta para fora do kit", () => {
    put("lib/bad.ts", 'import { db } from "@/config/firebase";\n');
    expect(() => run([{ from: "", to: "src/characters/kit", files: ["lib/bad.ts"] }])).toThrow(
      'lib/bad.ts importa "@/config/firebase", que não está no kit',
    );
  });

  it("falha quando um arquivo esperado não existe no Grimório", () => {
    expect(() => run([{ from: "", to: "src/characters/kit", files: ["lib/nada.ts"] }])).toThrow("lib/nada.ts");
  });
});
