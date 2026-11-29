import { describe, expect, it } from "vitest";
import { loadServiceAccount } from "../firebaseCredentials.js";

const SECRET = "-----BEGIN PRIVATE KEY-----\nSEGREDO-DE-TESTE\n-----END PRIVATE KEY-----\n";
const key = (patch: Record<string, unknown> = {}) =>
  JSON.stringify({
    type: "service_account",
    project_id: "altair-287d5",
    client_email: "bot@altair-287d5.iam.gserviceaccount.com",
    private_key: SECRET,
    ...patch,
  });

const files = (map: Record<string, string>) => (p: string) => {
  if (!(p in map)) throw Object.assign(new Error(`ENOENT: ${p}`), { code: "ENOENT" });
  return map[p];
};

describe("loadServiceAccount", () => {
  it("lê do caminho", () => {
    const sa = loadServiceAccount({ GOOGLE_APPLICATION_CREDENTIALS: " C:\\chaves\\bot.json " }, files({ "C:\\chaves\\bot.json": key() }));
    expect(sa).toEqual({
      projectId: "altair-287d5",
      clientEmail: "bot@altair-287d5.iam.gserviceaccount.com",
      privateKey: SECRET,
    });
  });

  it("prefere o JSON na variável", () => {
    const sa = loadServiceAccount(
      { FIREBASE_SERVICE_ACCOUNT_JSON: key({ client_email: "json@x" }), GOOGLE_APPLICATION_CREDENTIALS: "nao-usado.json" },
      files({}),
    );
    expect(sa.clientEmail).toBe("json@x");
  });

  it("sem variáveis dá o erro com instrução", () => {
    expect(() => loadServiceAccount({}, files({}))).toThrow(
      "Defina GOOGLE_APPLICATION_CREDENTIALS no .env com o caminho da chave da conta de serviço (veja o README).",
    );
  });

  it("arquivo ilegível", () => {
    expect(() => loadServiceAccount({ GOOGLE_APPLICATION_CREDENTIALS: "sumiu.json" }, files({}))).toThrow(
      "Não consegui ler a chave da conta de serviço em sumiu.json.",
    );
  });

  it("projeto errado ou JSON inválido é recusado", () => {
    const msg = "A chave da conta de serviço é inválida ou não é do projeto altair-287d5.";
    expect(() => loadServiceAccount({ FIREBASE_SERVICE_ACCOUNT_JSON: key({ project_id: "outro" }) }, files({}))).toThrow(msg);
    expect(() => loadServiceAccount({ FIREBASE_SERVICE_ACCOUNT_JSON: "{ não é json" }, files({}))).toThrow(msg);
    expect(() => loadServiceAccount({ FIREBASE_SERVICE_ACCOUNT_JSON: key({ private_key: "" }) }, files({}))).toThrow(msg);
  });

  it("a mensagem de erro nunca contém a private_key", () => {
    const attempts = [
      () => loadServiceAccount({ FIREBASE_SERVICE_ACCOUNT_JSON: key({ project_id: "outro" }) }, files({})),
      () => loadServiceAccount({ FIREBASE_SERVICE_ACCOUNT_JSON: SECRET }, files({})),
      () => loadServiceAccount({ FIREBASE_SERVICE_ACCOUNT_JSON: key({ client_email: 5 }) }, files({})),
    ];
    for (const attempt of attempts) {
      let message = "";
      try {
        attempt();
      } catch (e) {
        message = String((e as Error).message) + String((e as Error).stack ?? "") + JSON.stringify((e as { cause?: unknown }).cause ?? "");
      }
      expect(message).not.toBe("");
      expect(message).not.toContain("SEGREDO-DE-TESTE");
    }
  });
});
