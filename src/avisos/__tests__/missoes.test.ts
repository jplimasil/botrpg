import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMissoesAnnouncer, mensagemAceites, mensagemMissoes, type AceiteBot, type MissaoBot } from "../missoes.js";

const PNG = "data:image/webp;base64,UklGRg==";
const missao = (id: string, over: Partial<MissaoBot> = {}): MissaoBot => ({
  id,
  titulo: `Missão ${id}`,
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
  it("várias missões numa mensagem, com dificuldade, nível, recompensa, quem pediu e local; imagens anexadas", () => {
    const msg = mensagemMissoes([missao("a", { imagem: PNG }), missao("b", { nivel: null, contratante: "", local: "", recompensa: "" })]);
    expect(msg.content).toBe(
      [
        "📜 **Novas missões foram encontradas no mural da taberna!**",
        "• **Missão a** — ☠☠ · nível 3 · Recompensa: 200 Ouro · Quem pediu: Ilda · Local: Velmor",
        "• **Missão b** — ☠☠",
      ].join("\n"),
    );
    expect(msg.files).toHaveLength(1);
    expect(msg.files[0].name).toBe("missao-1.webp");
    expect(Buffer.isBuffer(msg.files[0].attachment)).toBe(true);
  });

  it("uma missão só usa o singular", () => {
    expect(mensagemMissoes([missao("a")]).content.split("\n")[0]).toBe("📜 **Uma nova missão foi encontrada no mural da taberna!**");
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

  it("junta as missões criadas em 20 s numa mensagem e marca como anunciadas", async () => {
    const { a, send, marcarMissoes } = setup();
    a.missoes([missao("a")]);
    await vi.advanceTimersByTimeAsync(5_000);
    a.missoes([missao("a"), missao("b")]);
    expect(send).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(15_000);
    expect(send).toHaveBeenCalledTimes(1);
    expect((send.mock.calls[0] as unknown as [{ content: string }])[0].content).toContain("Missão b");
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

  it("aceites novos saem logo, com o título da missão, e são marcados", async () => {
    const { a, send, marcarAceites } = setup();
    a.missoes([missao("a", { anunciada: true, titulo: "O Ladrão de Velmor" })]);
    a.aceites([aceite("a", "akira", "Akira"), aceite("a", "lyra", "Lyra", true)]);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(send).toHaveBeenCalledWith({ content: "⚔️ **Akira** aceitou a missão **O Ladrão de Velmor**", files: [] });
    expect(marcarAceites).toHaveBeenCalledWith([{ missaoId: "a", characterId: "akira" }]);
  });
});
