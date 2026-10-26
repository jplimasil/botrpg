import { describe, expect, it } from "vitest";
import { loadConfig } from "../config.js";

describe("loadConfig", () => {
  it("lê o token do ambiente", () => {
    expect(loadConfig({ DISCORD_TOKEN: " abc " })).toEqual({ token: "abc" });
  });

  it("explica o que fazer quando falta o token", () => {
    expect(() => loadConfig({})).toThrow("Defina DISCORD_TOKEN no arquivo .env");
    expect(() => loadConfig({ DISCORD_TOKEN: "  " })).toThrow("Defina DISCORD_TOKEN no arquivo .env");
  });
});
