import { describe, expect, it } from "vitest";
import { diffValores } from "../diff.js";

const status = (forca: number, sorte: number) => ({
  requisitos: [{ id: 1, name: "Força", value: forca, description: "" }],
  rolagem: [{ id: 1, name: "Sorte", value: sorte, description: "" }],
});

describe("diffValores", () => {
  it("junta numa linha os status que subiram", () => {
    expect(diffValores("Aya", status(48, 3), status(50, 4))).toEqual(["💪 **Aya** aumentou Força (48 → 50), Sorte (3 → 4)"]);
  });

  it("não avisa quando nada subiu", () => {
    expect(diffValores("Aya", status(50, 3), status(48, 3))).toEqual([]);
  });

  it("status que acabou de ser criado não é aumento", () => {
    expect(diffValores("Aya", { requisitos: [], rolagem: [] }, status(48, 3))).toEqual([]);
  });
});
