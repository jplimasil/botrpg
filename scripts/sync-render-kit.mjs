// Copia as peças de desenho do Grimório para src/render/kit, mantendo a mesma estrutura de pastas
// (assim os imports relativos continuam válidos). Rode com: npm run sync-kit
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "..", "necromancer-interactive-grimoire", "src", "features", "scenario");
const target = join(root, "src", "render", "kit");

const files = [
  "model/types.ts",
  "model/validate.ts",
  "model/geometry.ts",
  "board/elements/markerUtils.ts",
  "board/elements/MarkerView.tsx",
  "board/elements/ShapeView.tsx",
  "board/elements/StrokeView.tsx",
  "board/elements/TerrainView.tsx",
  "board/elements/TextView.tsx",
];

if (!existsSync(source)) {
  console.error(`Não encontrei o Grimório em ${source}. Coloque o repositório necromancer-interactive-grimoire ao lado do BotDiscord.`);
  process.exit(1);
}

for (const rel of files) {
  const from = join(source, rel);
  if (!existsSync(from)) {
    console.error(`Arquivo esperado não existe no Grimório: ${rel}`);
    process.exit(1);
  }
  // Imports relativos sem extensão funcionam com o bundler do Vite; o Node (NodeNext) exige ".js".
  const body = readFileSync(from, "utf8").replace(
    /(from\s+["'])(\.{1,2}\/[^"']+?)(["'])/g,
    (_m, a, p, b) => (/\.(js|ts|tsx|json)$/.test(p) ? `${a}${p}${b}` : `${a}${p}.js${b}`),
  );
  const header = `// Copiado de necromancer-interactive-grimoire (src/features/scenario/${rel}) — não editar; rode npm run sync-kit\n`;
  const to = join(target, rel);
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, header + body);
  console.log(`copiado: ${rel}`);
}
