// Copia do Grimório as peças de desenho do cenário e o modelo de personagem, mantendo a estrutura
// de pastas (assim os imports continuam válidos). Rode com: npm run sync-kit
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { syncGroups } from "./syncKit.mjs";

const botRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const grimorioSrc = resolve(botRoot, "..", "necromancer-interactive-grimoire", "src");

const groups = [
  {
    from: "features/scenario",
    to: "src/render/kit",
    files: [
      "model/types.ts",
      "model/validate.ts",
      "model/geometry.ts",
      "board/elements/markerUtils.ts",
      "board/elements/MarkerView.tsx",
      "board/elements/ShapeView.tsx",
      "board/elements/StrokeView.tsx",
      "board/elements/TerrainView.tsx",
      "board/elements/TextView.tsx",
    ],
  },
  {
    from: "",
    to: "src/characters/kit",
    files: [
      "types/character.ts",
      "lib/normalizeCharacter.ts",
      "lib/defaults.ts",
      "lib/resources.ts",
      "lib/slots.ts",
      "lib/spells.ts",
    ],
  },
  {
    // O mesmo motor de dados do site (o do Rollem).
    from: "",
    to: "src/dados/kit",
    files: ["lib/rollem/LICENSE", "lib/rollem/rollem.js", "lib/rollem/rollem.d.ts", "lib/rollem/random.ts", "features/dados/rolar.ts", "features/dados/legivel.ts"],
  },
  {
    // O formato da cópia de segurança, que o site lê.
    from: "",
    to: "src/backup/kit",
    files: ["features/backup/arquivo.ts"],
  },
];

if (!existsSync(grimorioSrc)) {
  console.error(`Não encontrei o Grimório em ${grimorioSrc}. Coloque o repositório necromancer-interactive-grimoire ao lado do BotDiscord.`);
  process.exit(1);
}

try {
  syncGroups({ grimorioSrc, botRoot, groups });
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
