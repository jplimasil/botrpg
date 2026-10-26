import { describe, expect, it } from "vitest";
import { findByName, normalize } from "../find.js";

const list = [
  { name: "Floresta Sombria", updatedAt: 3 },
  { name: "Taverna", updatedAt: 1 },
  { name: "Taverna 2", updatedAt: 5 },
  { name: "Masmorra das Águas", updatedAt: 2 },
];

describe("normalize", () => {
  it("remove acentos, maiúsculas e espaços extras", () => {
    expect(normalize("  Masmorra   das ÁGUAS ")).toBe("masmorra das aguas");
  });
});

describe("findByName", () => {
  it("encontra ignorando maiúsculas e acentos", () => {
    expect(findByName(list, "floresta sombria")).toEqual({ kind: "found", item: list[0] });
    expect(findByName(list, "masmorra das aguas")).toEqual({ kind: "found", item: list[3] });
  });

  it("nome exato vence quando outro também começa igual", () => {
    expect(findByName(list, "taverna")).toEqual({ kind: "found", item: list[1] });
  });

  it("aceita o início do nome quando só um bate", () => {
    expect(findByName(list, "Flo")).toEqual({ kind: "found", item: list[0] });
  });

  it("aceita um trecho quando só um contém", () => {
    expect(findByName(list, "sombr")).toEqual({ kind: "found", item: list[0] });
  });

  it("lista as opções quando vários batem, mais recentes primeiro", () => {
    const r = findByName(list, "a");
    expect(r.kind).toBe("ambiguous");
    if (r.kind === "ambiguous") expect(r.items.map((i) => i.name)).toEqual(["Taverna 2", "Floresta Sombria", "Masmorra das Águas", "Taverna"]);
  });

  it("limita a lista ambígua a 10", () => {
    const many = Array.from({ length: 15 }, (_, i) => ({ name: `Mapa ${i}`, updatedAt: i }));
    const r = findByName(many, "mapa");
    expect(r.kind === "ambiguous" && r.items.length).toBe(10);
  });

  it("não encontrado traz sugestões por palavras em comum", () => {
    expect(findByName(list, "sombria noite")).toEqual({ kind: "notFound", suggestions: [list[0]] });
    const r2 = findByName(list, "masmorra antiga");
    expect(r2).toEqual({ kind: "notFound", suggestions: [list[3]] });
    expect(findByName(list, "xyz")).toEqual({ kind: "notFound", suggestions: [] });
  });

  it("texto vazio", () => {
    expect(findByName(list, "   ")).toEqual({ kind: "empty" });
  });
});

describe("findByName sem updatedAt (personagens)", () => {
  it("lista as opções em ordem alfabética", () => {
    const people = [{ name: "Vagro" }, { name: "Aya" }, { name: "Ávila" }];
    const r = findByName(people, "a");
    expect(r.kind).toBe("ambiguous");
    if (r.kind === "ambiguous") expect(r.items.map((p) => p.name)).toEqual(["Ávila", "Aya"]);
  });
});
