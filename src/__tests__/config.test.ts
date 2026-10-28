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
    });
    expect(loadConfig({ DISCORD_TOKEN: "abc", AVISOS_CANAL_ID: "" })).toEqual({ token: "abc", linksFile: "data/vinculos.json" });
  });

  it("arquivo dos vínculos pode ser trocado", () => {
    expect(loadConfig({ DISCORD_TOKEN: "abc", VINCULOS_ARQUIVO: " /dados/v.json " }).linksFile).toBe("/dados/v.json");
  });

  it("recusa um canal que não é um ID", () => {
    expect(() => loadConfig({ DISCORD_TOKEN: "abc", AVISOS_CANAL_ID: "#geral" })).toThrow("AVISOS_CANAL_ID deve ser o ID do canal");
  });
});
