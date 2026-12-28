// Monta a pasta que vai para a branch `wispbyte` (o que o servidor baixa ao reiniciar):
// o bot já compilado, sem dependências de desenvolvimento. Antes, rode `npm run build`.
// Uso: node scripts/build-wispbyte.mjs <pasta-de-saída>
import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
if (!process.argv[2]) {
  console.error("Uso: node scripts/build-wispbyte.mjs <pasta-de-saída>");
  process.exit(1);
}
const out = resolve(process.argv[2]);
if (!existsSync(join(root, "dist", "index.js"))) {
  console.error("Não encontrei dist/index.js. Rode `npm run build` antes.");
  process.exit(1);
}

mkdirSync(out, { recursive: true });
// só as pastas geradas: arquivos apagados no código também somem do pacote
for (const dir of ["dist", "assets"]) {
  rmSync(join(out, dir), { recursive: true, force: true });
  cpSync(join(root, dir), join(out, dir), { recursive: true });
}

const { devDependencies: _, ...pkg } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const deploy = { ...pkg, private: true, scripts: { start: "node index.js" }, engines: { node: ">=22" } };
writeFileSync(join(out, "package.json"), `${JSON.stringify(deploy, null, 2)}\n`);
writeFileSync(join(out, "index.js"), 'import "./dist/index.js";\n');
// o que é só do servidor (segredos, vínculos do !eu sou) nunca entra na branch nem é apagado pelo git pull
writeFileSync(
  join(out, ".gitignore"),
  ["node_modules/", "data/", ".env", "altair-bot*.json", "service-account*.json", "*-firebase-adminsdk-*.json", ".gitconfig", ".npm/", ".cache/", "*.log", "*.zip", ""].join("\n"),
);

cpSync(join(root, "package-lock.json"), join(out, "package-lock.json"));
execSync("npm install --package-lock-only --ignore-scripts --no-audit --no-fund", { cwd: out, stdio: "inherit" });
console.log(`Pacote pronto em ${out}`);
