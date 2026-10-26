import { describe, expect, it } from "vitest";
import { lookup } from "../lookup.js";

const noun = { one: "personagem", many: "personagens", usage: "!personagem NomeDoPersonagem" };
const people = [{ name: "Preccis" }, { name: "Aya" }, { name: "Akira" }];

describe("lookup", () => {
  it("encontra", () => {
    expect(lookup(people, "precc", noun)).toEqual({ kind: "found", item: people[0] });
  });
  it("sem nome explica o uso", () => {
    expect(lookup(people, "  ", noun)).toEqual({ kind: "reply", content: "Use `!personagem NomeDoPersonagem`." });
  });
  it("ambíguo lista as opções", () => {
    expect(lookup(people, "a", noun)).toEqual({ kind: "reply", content: "Encontrei vários personagens: • Akira • Aya — digite o nome completo." });
  });
  it("não encontrado, com e sem sugestão", () => {
    expect(lookup([{ name: "Aya Sombria" }], "noite sombria", noun)).toEqual({
      kind: "reply",
      content: "Não encontrei nenhum personagem com “noite sombria”. Você quis dizer: Aya Sombria?",
    });
    expect(lookup(people, "zzz", noun)).toEqual({ kind: "reply", content: "Não encontrei nenhum personagem com “zzz”." });
  });
  it("ecoa no máximo 60 caracteres do que foi digitado", () => {
    const r = lookup(people, "x".repeat(500), noun);
    expect(r).toEqual({ kind: "reply", content: `Não encontrei nenhum personagem com “${"x".repeat(59)}…”.` });
  });
  it("nomes com markdown não quebram a formatação", () => {
    const r = lookup([{ name: "*Aya*" }, { name: "*Akira*" }], "a", noun);
    expect(r).toEqual({ kind: "reply", content: String.raw`Encontrei vários personagens: • \*Akira\* • \*Aya\* — digite o nome completo.` });
  });
});
