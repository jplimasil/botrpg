import { describe, expect, it } from "vitest";
import { rollExpression, splitNameAndValue } from "../dice.js";

/** Sequência fixa de "aleatórios" em [0, 1). */
const seq = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

describe("rollExpression", () => {
  it("número fixo não tem linha de dados", () => {
    expect(rollExpression("120")).toEqual({ kind: "ok", total: 120, line: null });
    expect(rollExpression("-2+10")).toEqual({ kind: "ok", total: 8, line: null });
  });

  it("rola dados e mostra cada valor", () => {
    expect(rollExpression("2d6+3", seq(0.5, 0.75))).toEqual({ kind: "ok", total: 12, line: "🎲 2d6+3: [4, 5] + 3 = **12**" });
    expect(rollExpression("D20", seq(0))).toEqual({ kind: "ok", total: 1, line: "🎲 d20: [1] = **1**" });
    expect(rollExpression("1d8+1d6-2", seq(0.99, 0))).toEqual({ kind: "ok", total: 7, line: "🎲 1d8+1d6-2: [8] + [1] - 2 = **7**" });
  });

  it("devolve o total mesmo quando é zero ou negativo (o comando decide)", () => {
    expect(rollExpression("1d4-10", seq(0))).toMatchObject({ kind: "ok", total: -9 });
  });

  it("muitos dados: só o total", () => {
    expect(rollExpression("30d6", seq(0.99))).toEqual({ kind: "ok", total: 180, line: "🎲 30d6: **180**" });
    expect(rollExpression("1d1000000", seq(0.999999))).toEqual({ kind: "ok", total: 1000000, line: "🎲 1d1000000: [1.000.000] = **1.000.000**" });
  });

  it("rejeita expressões inválidas", () => {
    for (const bad of ["", "abc", "2d", "d", "2d6+", "1.5", "0d6", "2d0", "++3", "3d6x2", "1e3"]) {
      expect(rollExpression(bad)).toEqual({ kind: "invalid" });
    }
  });

  it("rejeita valores grandes demais", () => {
    for (const big of ["101d6", "60d6+50d6", "1d1000001", "1000000001", Array.from({ length: 21 }, () => "1").join("+")]) {
      expect(rollExpression(big)).toEqual({ kind: "tooBig" });
    }
  });
});

describe("splitNameAndValue", () => {
  it("o valor é o fim da mensagem; espaços em volta de + e - são aceitos", () => {
    expect(splitNameAndValue("Vagro 2d6 + 3")).toEqual({ name: "Vagro", value: "2d6+3" });
    expect(splitNameAndValue("  Aya   Sombria  1d8 ")).toEqual({ name: "Aya Sombria", value: "1d8" });
    expect(splitNameAndValue("Goblin 2 5")).toEqual({ name: "Goblin 2", value: "5" });
  });

  it("falta nome ou valor", () => {
    expect(splitNameAndValue("Vagro")).toBeNull();
    expect(splitNameAndValue("12")).toBeNull();
    expect(splitNameAndValue("")).toBeNull();
  });
});
