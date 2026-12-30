import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeCharacter } from "../../characters/kit/lib/normalizeCharacter.js";
import type { CharacterData } from "../../characters/kit/types/character.js";
import { joinLines } from "../../util/text.js";
import { diffCharacter, diffQueda, diffStatus, hpPercent } from "../diff.js";
import { createWatcher } from "../watcher.js";

const char = (over: Partial<CharacterData> & { id?: string; name?: string } = {}): CharacterData => {
  const base = normalizeCharacter({ id: over.id ?? "a1", name: over.name ?? "Aya", level: 61 });
  return { ...base, hp: { current: 100, max: 100 }, conquistas: [], ...over };
};

describe("diffCharacter", () => {
  it("subida de nível", () => {
    expect(diffCharacter(char(), char({ level: 62 }))).toEqual(["📈 **Aya** subiu para o nível 62"]);
    expect(diffCharacter(char({ level: 62 }), char({ level: 61 }))).toEqual([]);
  });

  it("conquistas novas, ignorando maiúsculas e espaços das que já existiam", () => {
    const before = char({ name: "Cratus", conquistas: ["Matador de Ratos"] });
    const after = char({ name: "Cratus", conquistas: [" matador de ratos ", "Primeiros Passos", "  "] });
    expect(diffCharacter(before, after)).toEqual(["🏆 **Cratus** ganhou a conquista **Primeiros Passos**"]);
  });

  it("vida baixa de NPC: só a queda, sem revelar a porcentagem", () => {
    const hp = (current: number) => char({ name: "Orc", hp: { current, max: 1000 } });
    expect(diffCharacter(hp(1000), hp(240))).toEqual([]);
    expect(diffCharacter(hp(240), hp(50))).toEqual([]);
    expect(diffCharacter(hp(50), hp(0))).toEqual([]);
    expect(diffQueda(hp(50), hp(0))).toEqual(["☠️ **Orc** caiu (0 de vida)"]);
  });

  it("vida baixa avisa só ao entrar numa faixa pior (25%, 10%, 0)", () => {
    const hp = (current: number) => char({ name: "Ekom", ownerId: "davy", hp: { current, max: 1000 } });
    expect(diffCharacter(hp(1000), hp(300))).toEqual([]);
    expect(diffCharacter(hp(300), hp(240))).toEqual(["🩸 **Ekom** está com 24% de vida"]);
    expect(diffCharacter(hp(240), hp(200))).toEqual([]);
    expect(diffCharacter(hp(200), hp(100))).toEqual(["💀 **Ekom** está com 10% de vida"]);
    expect(diffCharacter(hp(1000), hp(3))).toEqual(["💀 **Ekom** está com 1% de vida"]);
    expect(diffQueda(hp(200), hp(100))).toEqual([]);
    expect(diffCharacter(hp(3), hp(0))).toEqual([]);
    expect(diffQueda(hp(0), hp(0))).toEqual([]);
    expect(diffQueda(hp(3), hp(0))).toEqual(["☠️ **Ekom** caiu (0 de vida)"]);
    // Curando não avisa; e depois de curar, cair de novo avisa de novo.
    expect(diffCharacter(hp(0), hp(500))).toEqual([]);
    expect(diffCharacter(hp(500), hp(50))).toEqual(["💀 **Ekom** está com 5% de vida"]);
  });

  it("vida máxima 0 não gera aviso", () => {
    expect(diffCharacter(char({ hp: { current: 0, max: 0 } }), char({ hp: { current: 0, max: 0 } }))).toEqual([]);
    expect(hpPercent({ current: 5, max: 0 })).toBe(0);
  });

  it("nomes não ativam markdown", () => {
    expect(diffCharacter(char({ name: "*Zé*" }), char({ name: "*Zé*", level: 62 }))).toEqual(["📈 **\\*Zé\\*** subiu para o nível 62"]);
  });
});

describe("createWatcher", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const setup = () => {
    const sent: string[][] = [];
    const w = createWatcher(diffCharacter, (lines) => sent.push(lines), 5000);
    return { w, sent };
  };

  it("a foto inicial não gera avisos", () => {
    const { w, sent } = setup();
    w.update([char({ level: 99, conquistas: ["X"], hp: { current: 0, max: 100 } })]);
    vi.advanceTimersByTime(60_000);
    expect(sent).toEqual([]);
  });

  it("espera a ficha assentar: digitar 62 não avisa 6", () => {
    const { w, sent } = setup();
    w.update([char()]);
    w.update([char({ level: 6 })]);
    vi.advanceTimersByTime(2000);
    w.update([char({ level: 62 })]);
    vi.advanceTimersByTime(4999);
    expect(sent).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(sent).toEqual([["📈 **Aya** subiu para o nível 62"]]);
  });

  it("compara com o último estado anunciado, não com o anterior", () => {
    const { w, sent } = setup();
    w.update([char()]);
    w.update([char({ level: 62 })]);
    vi.advanceTimersByTime(5000);
    w.update([char({ level: 62 })]);
    vi.advanceTimersByTime(5000);
    expect(sent).toHaveLength(1);
  });

  it("mudanças em outra ficha não atrasam o aviso", () => {
    const { w, sent } = setup();
    const ekom = (current: number) => char({ id: "e1", name: "Ekom", hp: { current, max: 100 } });
    w.update([char(), ekom(100)]);
    w.update([char({ level: 62 }), ekom(100)]);
    vi.advanceTimersByTime(3000);
    w.update([char({ level: 62 }), ekom(90)]);
    vi.advanceTimersByTime(2000);
    expect(sent).toEqual([["📈 **Aya** subiu para o nível 62"]]);
  });

  it("personagem novo vira base sem aviso; removido não avisa", () => {
    const { w, sent } = setup();
    w.update([char()]);
    w.update([char(), char({ id: "n1", name: "Novo", level: 10 })]);
    vi.advanceTimersByTime(5000);
    expect(sent).toEqual([]);
    w.update([char(), char({ id: "n1", name: "Novo", level: 11 })]);
    vi.advanceTimersByTime(5000);
    expect(sent).toEqual([["📈 **Novo** subiu para o nível 11"]]);
    // Removido e criado de novo: volta como personagem novo, sem aviso.
    w.update([char()]);
    w.update([char(), char({ id: "n1", name: "Novo", level: 30 })]);
    vi.advanceTimersByTime(5000);
    expect(sent).toHaveLength(1);
  });

  it("stop cancela avisos pendentes", () => {
    const { w, sent } = setup();
    w.update([char()]);
    w.update([char({ level: 62 })]);
    w.stop();
    vi.advanceTimersByTime(10_000);
    expect(sent).toEqual([]);
  });
});

describe("diffStatus", () => {
  const attr = (id: number, name: string, value: number) => ({ id, name, value, description: "" });
  const st = (forca: number, coragem: number, intuicao = 0) => ({
    requisitos: [attr(1, "Força", forca), attr(2, "Coragem", coragem), attr(3, "Agilidade", 99)],
    rolagem: [attr(1, "Intuição", intuicao)],
  });

  it("avisa cada marco novo, com o nome do ganho", () => {
    expect(diffStatus("Vagro", st(48, 0), st(50, 0))).toEqual(["🔓 **Vagro** liberou **Músculos Divinos** (Força 50)"]);
    expect(diffStatus("Vagro", st(9, 0), st(40, 0))).toEqual([
      "🔓 **Vagro** liberou **Aumento Gradativo** (Força 10)",
      "🔓 **Vagro** liberou **Tremor de Músculos** (Força 25)",
      "🔓 **Vagro** liberou **Salto de poder** (Força 40)",
    ]);
  });

  it("ganho sem nome usa o tipo; status sem tabela e descidas não avisam", () => {
    expect(diffStatus("Vagro", st(0, 9, 0), st(0, 10, 1))).toEqual([
      "🔓 **Vagro** liberou **Passiva de Coragem** (Coragem 10)",
      "🔓 **Vagro** liberou **Ganho de Intuição** (Intuição 1)",
    ]);
    expect(diffStatus("Vagro", st(50, 0), st(30, 0))).toEqual([]);
    expect(diffStatus("Vagro", st(12, 0), st(15, 0))).toEqual([]);
  });
});

describe("joinLines", () => {
  it("junta linhas sem passar do limite", () => {
    expect(joinLines(["aaa", "bbb", "cc"], 7)).toEqual(["aaa\nbbb", "cc"]);
    expect(joinLines(["x".repeat(10)], 5)).toEqual(["xxxx…"]);
    expect(joinLines([], 5)).toEqual([]);
  });
});
