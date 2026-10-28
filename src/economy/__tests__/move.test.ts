import { describe, expect, it } from "vitest";
import { normalizeCharacter } from "../../characters/kit/lib/normalizeCharacter.js";
import { moveCoins, moveItem, parseCoin } from "../move.js";

const pocao = { id: "i1", name: "Poção de Cura", quantity: 3, description: "Recupera 5 de vida" };
const vagro = normalizeCharacter({
  id: "v1",
  name: "Vagro",
  moedas: { ouro: 120, aco: 5, asteri: 0 },
  backpack: [pocao, { id: "i2", name: "Espada Velha" }, { id: "i3", name: "Poção de Mana", quantity: 2 }],
});
const aya = normalizeCharacter({ id: "a1", name: "Aya", moedas: { ouro: 10 }, capacidadeMochila: 2, backpack: [{ id: "x", name: "Corda" }] });
let n = 0;
const id = () => `novo-${++n}`;

describe("parseCoin", () => {
  it("aceita acento, maiúsculas e plural", () => {
    expect(parseCoin("Aço")).toBe("aco");
    expect(parseCoin("OUROS")).toBe("ouro");
    expect(parseCoin("asteri")).toBe("asteri");
    expect(parseCoin("50")).toBeUndefined();
  });
});

describe("moveCoins", () => {
  it("tira de um e põe no outro, sem mexer nas outras moedas", () => {
    expect(moveCoins(vagro, aya, "ouro", 50)).toEqual({
      kind: "ok",
      from: { ouro: 70, aco: 5, asteri: 0 },
      to: { ouro: 60, aco: 0, asteri: 0 },
      before: { from: 120, to: 10 },
    });
  });

  it("pagar tudo pode; mais que o saldo não", () => {
    expect(moveCoins(vagro, aya, "aco", 5).kind).toBe("ok");
    expect(moveCoins(vagro, aya, "aco", 6)).toEqual({ kind: "insufficient", have: 5 });
  });
});

describe("moveItem", () => {
  it("dar parte da pilha diminui a quantidade e abre espaço novo em quem recebe", () => {
    const r = moveItem(vagro, aya, "pocao de cura", 2, id);
    expect(r.kind).toBe("ok");
    if (r.kind !== "ok") return;
    expect(r.from.find((i) => i.id === "i1")?.quantity).toBe(1);
    expect(r.to).toEqual([{ id: "x", name: "Corda" }, { ...pocao, id: "novo-1", quantity: 2 }]);
    expect(r.stacked).toBe(false);
  });

  it("dar tudo tira o item da mochila; item igual em quem recebe soma", () => {
    const comPocao = { ...aya, backpack: [{ ...pocao, id: "p", quantity: 1 }] };
    const r = moveItem(vagro, comPocao, "poção de cura", 3, id);
    expect(r.kind).toBe("ok");
    if (r.kind !== "ok") return;
    expect(r.from.map((i) => i.id)).toEqual(["i2", "i3"]);
    expect(r.to).toEqual([{ ...pocao, id: "p", quantity: 4 }]);
    expect(r.stacked).toBe(true);
  });

  it("item sem quantidade conta como 1", () => {
    const r = moveItem(vagro, aya, "espada", 1, id);
    expect(r.kind === "ok" && r.from.some((i) => i.id === "i2")).toBe(false);
    expect(moveItem(vagro, aya, "espada", 2, id)).toMatchObject({ kind: "notEnough", have: 1 });
  });

  it("nome ambíguo, inexistente e mochila cheia", () => {
    expect(moveItem(vagro, aya, "poção", 1, id)).toEqual({ kind: "ambiguous", names: expect.arrayContaining(["Poção de Cura", "Poção de Mana"]) });
    expect(moveItem(vagro, aya, "machado", 1, id)).toMatchObject({ kind: "notFound" });
    const cheia = { ...aya, backpack: [{ id: "x", name: "Corda" }, { id: "y", name: "Tocha" }] };
    expect(moveItem(vagro, cheia, "espada", 1, id)).toEqual({ kind: "full", capacity: 2 });
  });
});
