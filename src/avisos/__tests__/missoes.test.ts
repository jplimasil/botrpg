import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMissoesAnnouncer, mensagemAceites, mensagensMissoes, type AceiteBot, type MissaoBot } from "../missoes.js";

const PNG = "data:image/webp;base64,UklGRg==";
const missao = (id: string, over: Partial<MissaoBot> = {}): MissaoBot => ({
  id,
  titulo: `Missão ${id}`,
  descricao: "",
  recompensa: "200 Ouro",
  dificuldade: 2,
  nivel: 3,
  contratante: "Ilda",
  local: "Velmor",
  imagem: null,
  anunciada: false,
  ...over,
});
const aceite = (missaoId: string, characterId: string, nome: string, anunciado = false): AceiteBot => ({ missaoId, characterId, nome, anunciado });

describe("mensagens das missões", () => {
  it("uma missão completa vira um cartaz com campos e a imagem dentro dele", () => {
    const [msg, ...resto] = mensagensMissoes([missao("a", { imagem: PNG, descricao: "Um *ladrão*\nsumiu." })]);
    expect(resto).toEqual([]);
    expect(msg.content).toBe("📜 **Uma nova missão foi encontrada no mural da taberna!**");
    expect(msg.files.map((f) => f.name)).toEqual(["missao.webp"]);
    expect(Buffer.isBuffer(msg.files[0].attachment)).toBe(true);
    const [e] = msg.embeds;
    expect(e).toMatchObject({ title: "Missão a", description: "Um \\*ladrão\\*\nsumiu.", image: { url: "attachment://missao.webp" } });
    expect(e.fields!.map((f) => [f.name, f.value])).toEqual([
      ["Dificuldade", "☠️☠️ (2 de 5)"],
      ["Nível recomendado", "3"],
      ["💰 Recompensa", "200 Ouro"],
      ["Quem pediu", "Ilda"],
      ["Local", "Velmor"],
    ]);
  });

  it("o que não foi preenchido não deixa campo vazio, e sem imagem não há anexo", () => {
    const [msg] = mensagensMissoes([missao("b", { nivel: null, contratante: "", local: "", recompensa: "" })]);
    expect(msg.files).toEqual([]);
    expect(msg.embeds[0]).not.toHaveProperty("image");
    expect(msg.embeds[0]).not.toHaveProperty("description");
    expect(msg.embeds[0].fields!.map((f) => f.value)).toEqual(["☠️☠️ (2 de 5)", "Qualquer"]);
  });

  it("várias missões: uma mensagem para cada, e o anúncio só na primeira", () => {
    const msgs = mensagensMissoes([missao("a", { imagem: PNG }), missao("b", { imagem: PNG })]);
    expect(msgs.map((m) => m.content)).toEqual(["📜 **2 novas missões foram encontradas no mural da taberna!**", ""]);
    expect(msgs.map((m) => m.files.length)).toEqual([1, 1]);
  });

  it("textos no tamanho máximo do site cabem no limite do Discord", () => {
    const x = "*".repeat(2000);
    const [{ embeds }] = mensagensMissoes([missao("a", { titulo: x.slice(0, 120), descricao: x, recompensa: x.slice(0, 300), contratante: x.slice(0, 80), local: x.slice(0, 80) })]);
    expect(embeds[0].title!.length).toBeLessThanOrEqual(256);
    expect(embeds[0].description!.length).toBeLessThanOrEqual(4096);
    for (const f of embeds[0].fields!) expect(f.value.length).toBeLessThanOrEqual(1024);
    expect(JSON.stringify(embeds[0]).length).toBeLessThan(6000);
  });

  it("quem aceitou", () => {
    expect(mensagemAceites([aceite("a", "akira", "Akira")], new Map([["a", "O Ladrão de Velmor"]]))).toEqual([
      "⚔️ **Akira** aceitou a missão **O Ladrão de Velmor**",
    ]);
  });
});

describe("anúncio das missões", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function setup() {
    const send = vi.fn(async () => {});
    const marcarMissoes = vi.fn(async () => {});
    const marcarAceites = vi.fn(async () => {});
    const a = createMissoesAnnouncer({ send, marcarMissoes, marcarAceites, esperaMs: 20_000 });
    return { a, send, marcarMissoes, marcarAceites };
  }

  it("junta as missões criadas em 20 s num anúncio e marca como anunciadas", async () => {
    const { a, send, marcarMissoes } = setup();
    a.missoes([missao("a")]);
    await vi.advanceTimersByTimeAsync(5_000);
    a.missoes([missao("a"), missao("b")]);
    expect(send).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(15_000);
    expect(send).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(send.mock.calls[0])).toContain("2 novas missões");
    expect(JSON.stringify(send.mock.calls[1])).toContain("Missão b");
    expect(marcarMissoes).toHaveBeenCalledWith(["a", "b"]);
  });

  it("missão já anunciada (ou excluída antes da hora) não é anunciada", async () => {
    const { a, send } = setup();
    a.missoes([missao("a", { anunciada: true }), missao("b")]);
    a.missoes([missao("a", { anunciada: true })]); // b foi excluída
    await vi.advanceTimersByTimeAsync(20_000);
    expect(send).not.toHaveBeenCalled();
  });

  it("não repete enquanto a marca de anunciada ainda não chegou", async () => {
    const { a, send } = setup();
    a.missoes([missao("a")]);
    await vi.advanceTimersByTimeAsync(20_000);
    a.missoes([missao("a")]); // a escuta ainda mostra anunciada: false
    await vi.advanceTimersByTimeAsync(20_000);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("se o envio falhar, tenta de novo depois", async () => {
    const { a, send, marcarMissoes } = setup();
    send.mockRejectedValueOnce(new Error("offline"));
    a.missoes([missao("a")]);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(marcarMissoes).not.toHaveBeenCalled();
    a.missoes([missao("a")]);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(send).toHaveBeenCalledTimes(2);
    expect(marcarMissoes).toHaveBeenCalledWith(["a"]);
  });

  it("se só a segunda falhar, a primeira não se repete", async () => {
    const { a, send, marcarMissoes } = setup();
    send.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("offline"));
    a.missoes([missao("a"), missao("b")]);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(marcarMissoes).toHaveBeenLastCalledWith(["a"]);
    a.missoes([missao("a", { anunciada: true }), missao("b")]);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(send).toHaveBeenCalledTimes(3);
    expect(marcarMissoes).toHaveBeenLastCalledWith(["b"]);
  });

  it("aceites novos saem logo, com o título da missão, e são marcados", async () => {
    const { a, send, marcarAceites } = setup();
    a.missoes([missao("a", { anunciada: true, titulo: "O Ladrão de Velmor" })]);
    a.aceites([aceite("a", "akira", "Akira"), aceite("a", "lyra", "Lyra", true)]);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(send).toHaveBeenCalledWith({ content: "⚔️ **Akira** aceitou a missão **O Ladrão de Velmor**", embeds: [], files: [] });
    expect(marcarAceites).toHaveBeenCalledWith([{ missaoId: "a", characterId: "akira" }]);
  });
});
