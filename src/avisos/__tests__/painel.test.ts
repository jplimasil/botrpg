import { describe, expect, it, vi } from "vitest";
import { normalizeCharacter } from "../../characters/kit/lib/normalizeCharacter.js";
import type { CharacterData, PainelMarca } from "../../characters/kit/types/character.js";
import { createPainelAnnouncer } from "../painel.js";

const char = (id: string, name: string, hp: number, max: number, painel?: PainelMarca, ownerId?: string): CharacterData => ({
  ...normalizeCharacter({ id, name }),
  hp: { current: hp, max },
  ...(painel ? { painel } : {}),
  ...(ownerId ? { ownerId } : {}),
});
const golpe = (id: string, valor: number, tipo: PainelMarca["tipo"] = "aplicar", recurso: PainelMarca["recurso"] = "hp"): PainelMarca => ({
  id,
  tipo,
  recurso,
  valor,
});

function setup(initial: CharacterData[]) {
  const send = vi.fn();
  const a = createPainelAnnouncer(send);
  a.update(initial);
  return { a, send };
}

describe("avisos do Painel do Mestre", () => {
  it("ao ligar, as marcas que já existem não são anunciadas", () => {
    const { send } = setup([char("akira", "Akira", 26, 50, golpe("g0", -8), "ana")]);
    expect(send).not.toHaveBeenCalled();
  });

  it("golpe em grupo vira uma mensagem; jogador mostra a vida, NPC não", () => {
    const { a, send } = setup([char("akira", "Akira", 34, 50, undefined, "ana"), char("orc", "Orc", 60, 60)]);
    a.update([char("akira", "Akira", 26, 50, golpe("g1", -8), "ana"), char("orc", "Orc", 52, 60, golpe("g1", -8))]);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(["⚔️ **Akira** tomou **8** de dano (26/50 ❤️)", "⚔️ **Orc** tomou **8** de dano"]);
  });

  it("a mesma marca chegando de novo não repete o aviso", () => {
    const { a, send } = setup([char("akira", "Akira", 34, 50, undefined, "ana")]);
    const hit = [char("akira", "Akira", 26, 50, golpe("g1", -8), "ana")];
    a.update(hit);
    a.update(hit);
    a.update([char("akira", "Akira", 27, 50, golpe("g1", -8), "ana")]);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("cura e Desfazer", () => {
    const { a, send } = setup([char("lyra", "Lyra", 18, 40, undefined, "bia"), char("orc", "Orc", 52, 60)]);
    a.update([char("lyra", "Lyra", 23, 40, golpe("g2", 5), "bia"), char("orc", "Orc", 52, 60)]);
    a.update([char("lyra", "Lyra", 18, 40, golpe("g3", -5, "desfazer"), "bia"), char("orc", "Orc", 60, 60, golpe("g4", 8, "desfazer"))]);
    expect(send.mock.calls).toEqual([
      [["✨ **Lyra** recebeu **5** de cura (23/40 ❤️)"]],
      [["↩️ A cura em **Lyra** foi desfeita (18/40 ❤️)"]],
      [["↩️ O dano em **Orc** foi desfeito"]],
    ]);
  });

  it("Mana, Energia e golpes que não mudaram a vida ficam em silêncio", () => {
    const { a, send } = setup([char("akira", "Akira", 0, 50, undefined, "ana")]);
    a.update([char("akira", "Akira", 0, 50, golpe("g5", -10, "aplicar", "mp"), "ana")]);
    a.update([char("akira", "Akira", 0, 50, golpe("g6", 0), "ana")]);
    expect(send).not.toHaveBeenCalled();
  });

  it("personagem novo com marca vira base, sem aviso; nomes não ativam markdown", () => {
    const { a, send } = setup([]);
    a.update([char("x", "*Zé*", 10, 10, golpe("g7", -1))]);
    expect(send).not.toHaveBeenCalled();
    a.update([char("x", "*Zé*", 9, 10, golpe("g8", -1))]);
    expect(send).toHaveBeenCalledWith(["⚔️ **\\*Zé\\*** tomou **1** de dano"]);
  });
});
