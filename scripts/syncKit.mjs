// Copia arquivos do Grimório para dentro do bot, ajustando os imports para o Node (NodeNext).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";

/**
 * @typedef {{ from: string; to: string; files: string[] }} Group
 *   from: pasta de origem relativa a src/ do Grimório ("" = a própria src/);
 *   to: pasta de destino relativa à raiz do bot; files: caminhos relativos a `from`.
 */

const IMPORT = /(from\s+["'])([^"']+)(["'])/g;

const withJs = (p) => (/\.(js|ts|tsx|json)$/.test(p) ? p : `${p}.js`);

/** Resolve "@/x/y" para um caminho relativo ao arquivo, desde que o alvo também seja copiado neste grupo. */
function rewriteAlias(spec, rel, group) {
  const fromSrc = spec.slice(2);
  const prefix = group.from ? `${group.from}/` : "";
  const inGroup = fromSrc.startsWith(prefix) ? fromSrc.slice(prefix.length) : null;
  const copied = inGroup !== null && group.files.some((f) => f.replace(/\.(ts|tsx)$/, "") === inGroup);
  if (!copied) throw new Error(`${rel} importa "${spec}", que não está no kit — inclua o arquivo na lista do grupo.`);
  let relPath = posix.relative(posix.dirname(rel), inGroup);
  if (!relPath.startsWith(".")) relPath = `./${relPath}`;
  return withJs(relPath);
}

/**
 * @param {{ grimorioSrc: string; botRoot: string; groups: Group[]; log?: (msg: string) => void }} opts
 */
export function syncGroups({ grimorioSrc, botRoot, groups, log = console.log }) {
  for (const group of groups) {
    for (const rel of group.files) {
      const srcRel = group.from ? `${group.from}/${rel}` : rel;
      const from = join(grimorioSrc, srcRel);
      if (!existsSync(from)) throw new Error(`Arquivo esperado não existe no Grimório: src/${srcRel}`);
      const body = readFileSync(from, "utf8").replace(IMPORT, (_m, a, spec, b) => {
        if (spec.startsWith("@/")) return `${a}${rewriteAlias(spec, rel, group)}${b}`;
        if (spec.startsWith("./") || spec.startsWith("../")) return `${a}${withJs(spec)}${b}`;
        return `${a}${spec}${b}`;
      });
      const header = `// Copiado de necromancer-interactive-grimoire (src/${srcRel}) — não editar; rode npm run sync-kit\n`;
      const to = join(botRoot, group.to, rel);
      mkdirSync(dirname(to), { recursive: true });
      writeFileSync(to, header + body);
      log(`copiado: src/${srcRel}`);
    }
  }
}
