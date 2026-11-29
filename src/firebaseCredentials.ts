import { readFileSync } from "node:fs";
import type { ServiceAccount } from "firebase-admin/app";

const PROJECT_ID = "altair-287d5";

const MISSING = "Defina GOOGLE_APPLICATION_CREDENTIALS no .env com o caminho da chave da conta de serviço (veja o README).";
const INVALID = `A chave da conta de serviço é inválida ou não é do projeto ${PROJECT_ID}.`;

/**
 * Chave da conta de serviço do Firebase (o bot pode tudo: o Admin SDK ignora as regras).
 * Ordem: `FIREBASE_SERVICE_ACCOUNT_JSON` (o conteúdo, para hospedagens sem arquivo) e depois
 * `GOOGLE_APPLICATION_CREDENTIALS` (o caminho do arquivo). As mensagens de erro nunca levam o conteúdo da chave.
 */
export function loadServiceAccount(
  env: Record<string, string | undefined>,
  readFile: (path: string) => string = (p) => readFileSync(p, "utf8"),
): ServiceAccount {
  const inline = (env.FIREBASE_SERVICE_ACCOUNT_JSON ?? "").trim();
  const path = (env.GOOGLE_APPLICATION_CREDENTIALS ?? "").trim();

  let text: string;
  if (inline) {
    text = inline;
  } else if (path) {
    try {
      text = readFile(path);
    } catch {
      throw new Error(`Não consegui ler a chave da conta de serviço em ${path}.`);
    }
  } else {
    throw new Error(MISSING);
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    // sem `cause`: o erro do JSON.parse cita trechos do texto (a chave)
    throw new Error(INVALID);
  }
  const d = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const ok =
    d.project_id === PROJECT_ID &&
    typeof d.client_email === "string" &&
    d.client_email !== "" &&
    typeof d.private_key === "string" &&
    d.private_key !== "";
  if (!ok) throw new Error(INVALID);
  return { projectId: PROJECT_ID, clientEmail: d.client_email as string, privateKey: d.private_key as string };
}
