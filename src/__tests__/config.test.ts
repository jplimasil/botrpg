import { describe, expect, it } from "vitest";
import { loadConfig } from "../config.js";

describe("loadConfig", () => {
  it("lê o token do ambiente", () => {
    expect(loadConfig({ DISCORD_TOKEN: " abc " })).toEqual({ token: "abc", linksFile: "data/vinculos.json" });
  });

  it("explica o que fazer quando falta o token", () => {
    expect(() => loadConfig({})).toThrow("Defina DISCORD_TOKEN no arquivo .env");
    expect(() => loadConfig({ DISCORD_TOKEN: "  " })).toThrow("Defina DISCORD_TOKEN no arquivo .env");
  });

  it("lê o canal dos avisos, que é opcional", () => {
    expect(loadConfig({ DISCORD_TOKEN: "abc", AVISOS_CANAL_ID: " 1184939257865977958 " })).toEqual({
      token: "abc",
      linksFile: "data/vinculos.json",
      avisosChannelId: "1184939257865977958",
      fichaChannelId: "1184939257865977958",
      statusChannelId: "1184939257865977958",
      missoesChannelId: "1184939257865977958",
    });
    expect(loadConfig({ DISCORD_TOKEN: "abc", AVISOS_CANAL_ID: "" })).toEqual({ token: "abc", linksFile: "data/vinculos.json" });
  });

  it("arquivo dos vínculos pode ser trocado", () => {
    expect(loadConfig({ DISCORD_TOKEN: "abc", VINCULOS_ARQUIVO: " /dados/v.json " }).linksFile).toBe("/dados/v.json");
  });

  it("BACKUP_CANAL_ID liga as cópias de segurança", () => {
    expect(loadConfig({ DISCORD_TOKEN: "x" }).backupChannelId).toBeUndefined();
    expect(loadConfig({ DISCORD_TOKEN: "x", BACKUP_CANAL_ID: "111111111111111111" }).backupChannelId).toBe("111111111111111111");
  });

  it("recusa um canal que não é um ID", () => {
    expect(() => loadConfig({ DISCORD_TOKEN: "abc", AVISOS_CANAL_ID: "#geral" })).toThrow("AVISOS_CANAL_ID deve ser o ID do canal");
  });

  it("FICHA_CANAL_ID: canal das fichas; sem ele, os avisos de ficha seguem no canal dos avisos", () => {
    const base = { DISCORD_TOKEN: "x", AVISOS_CANAL_ID: "111111111111111111" };
    expect(loadConfig(base).fichaChannelId).toBe("111111111111111111");
    expect(loadConfig({ ...base, FICHA_CANAL_ID: " 333333333333333333 " })).toMatchObject({
      avisosChannelId: "111111111111111111",
      fichaChannelId: "333333333333333333",
    });
    expect(loadConfig({ DISCORD_TOKEN: "x", FICHA_CANAL_ID: "333333333333333333" }).avisosChannelId).toBeUndefined();
    expect(() => loadConfig({ ...base, FICHA_CANAL_ID: "ficha" })).toThrow(/FICHA_CANAL_ID/);
  });

  it("STATUS, MISSOES e CENARIOS têm canal próprio; sem eles, status segue a ficha e missões seguem os avisos", () => {
    const [a, f, s, m, c] = ["1", "2", "3", "4", "5"].map((n) => n.repeat(18));
    const base = { DISCORD_TOKEN: "x", AVISOS_CANAL_ID: a, FICHA_CANAL_ID: f };
    const padrao = loadConfig(base);
    expect(padrao).toMatchObject({ statusChannelId: f, missoesChannelId: a });
    expect(padrao.cenariosChannelId).toBeUndefined();
    expect(loadConfig({ ...base, STATUS_CANAL_ID: s, MISSOES_CANAL_ID: m, CENARIOS_CANAL_ID: c })).toMatchObject({
      fichaChannelId: f,
      statusChannelId: s,
      missoesChannelId: m,
      cenariosChannelId: c,
    });
    for (const nome of ["STATUS_CANAL_ID", "MISSOES_CANAL_ID", "CENARIOS_CANAL_ID"]) {
      expect(() => loadConfig({ ...base, [nome]: "geral" })).toThrow(nome);
    }
  });

  it("DADOS_CANAL_ID: canal só para as rolagens; sem ele, não saem em canal nenhum", () => {
    const base = { DISCORD_TOKEN: "x", AVISOS_CANAL_ID: "111111111111111111" };
    expect(loadConfig(base).dadosChannelId).toBeUndefined();
    expect(loadConfig({ ...base, DADOS_CANAL_ID: "222222222222222222" }).dadosChannelId).toBe("222222222222222222");
    expect(() => loadConfig({ ...base, DADOS_CANAL_ID: "dados" })).toThrow(/DADOS_CANAL_ID/);
  });
});
