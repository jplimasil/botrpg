import { describe, expect, it, vi } from "vitest";
import { createDadosAnnouncer, linhasRolagem, type RolagemBot } from "../dados.js";

const rolagem = (id: string, ms: number, over: Partial<RolagemBot> = {}): RolagemBot => ({
  id,
  autor: "Ana",
  personagem: "Akira",
  resultado: "'força', ` 13 ` ⟵ [**6**, 4, 3, ~~2~~] 4d6kh3",
  criadoEm: ms,
  doDiscord: false,
  ...over,
});

describe("mensagem da rolagem", () => {
  it("quem rolou, o total em destaque e a conta pequena embaixo", () => {
    expect(linhasRolagem(rolagem("a", 1))).toEqual(["🎲 **Akira** (Ana)", "### força: 13", "-# 4d6kh3 (**6**, 4, 3, ~~2~~)"]);
    expect(linhasRolagem(rolagem("a", 1, { personagem: null, resultado: "` 14 ` ⟵ [14] 1d20" }))).toEqual(["🎲 **Ana**", "### Total: 14", "-# 1d20 (14)"]);
  });
  it("várias rolagens vão uma por linha, abaixo do nome", () => {
    expect(linhasRolagem(rolagem("a", 1, { resultado: "` 3 ` ⟵ [3] 1d8\n` 4 ` ⟵ [4] 1d8" }))).toEqual(["🎲 **Akira** (Ana)", "**3** ⟵ 1d8 (3)", "**4** ⟵ 1d8 (4)"]);
  });
});

describe("anúncio das rolagens", () => {
  const setup = () => {
    const send = vi.fn();
    return { send, a: createDadosAnnouncer(send) };
  };

  it("ao ligar, o que já foi rolado não sai; depois, cada rolagem nova sai uma vez, na ordem", () => {
    const { a, send } = setup();
    a.update([rolagem("velha", 10)]);
    expect(send).not.toHaveBeenCalled();
    a.update([rolagem("c", 30, { autor: "C", personagem: null }), rolagem("b", 20, { autor: "B", personagem: null }), rolagem("velha", 10)]);
    a.update([rolagem("c", 30), rolagem("b", 20), rolagem("velha", 10)]);
    expect(send.mock.calls.map(([l]) => l[0])).toEqual(["🎲 **B**", "🎲 **C**"]);
  });

  it("mesa ainda sem rolagens: a primeira sai", () => {
    const { a, send } = setup();
    a.update([]);
    a.update([rolagem("a", 5)]);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("rolagem antiga que volta para a lista não sai", () => {
    const { a, send } = setup();
    a.update([rolagem("b", 20)]);
    a.update([rolagem("a", 10)]);
    expect(send).not.toHaveBeenCalled();
  });

  it("rolagem feita no Discord não sai de novo: o bot já respondeu lá", () => {
    const { a, send } = setup();
    a.update([]);
    a.update([rolagem("a", 5, { doDiscord: true }), rolagem("b", 6)]);
    expect(send).toHaveBeenCalledTimes(1);
  });
});
