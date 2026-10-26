import { describe, expect, it } from "vitest";
import { relativeTime } from "../relativeTime.js";
import { withTimeout } from "../withTimeout.js";

describe("relativeTime", () => {
  const now = Date.UTC(2026, 9, 26, 12, 0, 0);
  it("formata em português", () => {
    expect(relativeTime(now - 30_000, now)).toBe("agora");
    expect(relativeTime(now - 5 * 60_000, now)).toBe("há 5 minutos");
    expect(relativeTime(now - 3 * 3_600_000, now)).toBe("há 3 horas");
    expect(relativeTime(now - 2 * 86_400_000, now)).toBe("anteontem");
  });
});

describe("withTimeout", () => {
  it("rejeita quando passa do limite", async () => {
    await expect(withTimeout(new Promise(() => undefined), 10)).rejects.toThrow("Tempo esgotado");
    await expect(withTimeout(Promise.resolve(3), 10)).resolves.toBe(3);
  });
});
