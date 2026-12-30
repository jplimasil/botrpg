import { beforeEach, describe, expect, it, vi } from "vitest";
import { createCenarioCommand } from "../cenario.js";
import { createRegistry, type MessageLike } from "../registry.js";

type Reply = { content: string; files?: { attachment: Buffer; name: string }[] };

function fakeMessage(content: string, channelId = "ch1", bot = false) {
  const replies: Reply[] = [];
  const msg: MessageLike = {
    author: { id: "u1", bot },
    content,
    channelId,
    channel: { sendTyping: vi.fn(async () => undefined), send: vi.fn(async () => undefined) },
    reply: vi.fn(async (r: Reply) => {
      replies.push(r);
      return undefined;
    }),
  };
  return { msg, replies };
}

const scenarios = [
  { id: "s1", name: "Floresta Sombria", grid: { cols: 30, rows: 20, cell: 64, scale: null, showCoords: true }, elementCount: 2, rev: 1, updatedAt: Date.now() - 5 * 60_000 },
  { id: "s2", name: "Taverna", grid: { cols: 10, rows: 8, cell: 64, scale: null, showCoords: true }, elementCount: 0, rev: 1, updatedAt: Date.now() - 60_000 },
  { id: "s3", name: "Taverna Velha", grid: { cols: 10, rows: 8, cell: 64, scale: null, showCoords: true }, elementCount: 1, rev: 1, updatedAt: Date.now() },
];

function setup(over: Partial<Parameters<typeof createCenarioCommand>[0]> = {}) {
  const deps = {
    list: vi.fn(async () => scenarios),
    load: vi.fn(async () => ({ elements: [{ id: "e1" }, { id: "e2" }] as never[], characters: new Map() })),
    render: vi.fn(() => Buffer.from("png")),
    ...over,
  };
  const command = createCenarioCommand(deps);
  const registry = createRegistry([command], { cooldownMs: 3000 });
  return { deps, registry };
}

beforeEach(() => vi.useRealTimers());

describe("!cenario", () => {
  it("sem nome explica o uso", async () => {
    const { registry } = setup();
    const { msg, replies } = fakeMessage("!cenario");
    await registry.handle(msg);
    expect(replies[0].content).toBe("Use `!cenario NomeDoCenário`.");
  });

  it("encontra pelo nome flexível e responde com imagem e resumo", async () => {
    const { registry, deps } = setup();
    const { msg, replies } = fakeMessage("!CENARIO floresta sombria");
    await registry.handle(msg);
    expect(msg.channel.sendTyping).toHaveBeenCalled();
    expect(deps.load).toHaveBeenCalledWith(scenarios[0]);
    expect(replies[0].files?.[0].name).toBe("cenario-floresta-sombria.png");
    expect(replies[0].content).toBe("🗺️ **Floresta Sombria** · 30×20 · 2 elementos · atualizado há 5 minutos");
  });

  it("com canal dos cenários, a imagem sai lá e quem pediu recebe só o caminho", async () => {
    const send = vi.fn(async () => undefined);
    const { registry } = setup({ canal: { id: "mapas", send } });
    const { msg, replies } = fakeMessage("!cenario floresta sombria");
    await registry.handle(msg);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ content: expect.stringContaining("Floresta Sombria"), files: [expect.anything()] }));
    expect(replies).toEqual([expect.objectContaining({ content: "🗺️ **Floresta Sombria** está em <#mapas>." })]);
    expect(replies[0].files).toBeUndefined();
  });

  it("pedido feito no próprio canal dos cenários é respondido ali", async () => {
    const send = vi.fn(async () => undefined);
    const { registry } = setup({ canal: { id: "mapas", send } });
    const { msg, replies } = fakeMessage("!cenario floresta sombria", "mapas");
    await registry.handle(msg);
    expect(send).not.toHaveBeenCalled();
    expect(replies[0].files).toHaveLength(1);
  });

  it("se o canal dos cenários falhar, a imagem sai onde foi pedida", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    const { registry } = setup({ canal: { id: "mapas", send: vi.fn(async () => Promise.reject(new Error("sem permissão"))) } });
    const { msg, replies } = fakeMessage("!cenario floresta sombria");
    await registry.handle(msg);
    expect(replies).toHaveLength(1);
    expect(replies[0].files).toHaveLength(1);
  });

  it("nunca deixa a resposta mencionar alguém (@everyone, @here, cargos, usuários)", async () => {
    const { registry } = setup();
    const { msg } = fakeMessage("!cenario @everyone");
    await registry.handle(msg);
    expect(msg.reply).toHaveBeenCalledWith(expect.objectContaining({ allowedMentions: { parse: [], repliedUser: false } }));
    const { msg: ok } = fakeMessage("!cenario taverna", "ch2");
    await registry.handle(ok);
    expect(ok.reply).toHaveBeenCalledWith(expect.objectContaining({ allowedMentions: { parse: [], repliedUser: false } }));
  });

  it("lista as opções quando o nome é ambíguo", async () => {
    const { registry } = setup();
    const { msg, replies } = fakeMessage("!cenario tav");
    await registry.handle(msg);
    expect(replies[0].content).toBe("Encontrei vários cenários: • Taverna Velha • Taverna — digite o nome completo.");
  });

  it("não encontrado com sugestão", async () => {
    const { registry } = setup();
    const { msg, replies } = fakeMessage("!cenario floresta escura");
    await registry.handle(msg);
    expect(replies[0].content).toBe("Não encontrei nenhum cenário com “floresta escura”. Você quis dizer: Floresta Sombria?");
  });

  it("ecoa no máximo 60 caracteres do nome digitado", async () => {
    const { registry } = setup();
    const { msg, replies } = fakeMessage(`!cenario ${"x".repeat(1990)}`);
    await registry.handle(msg);
    expect(replies[0].content).toBe(`Não encontrei nenhum cenário com “${"x".repeat(59)}…”.`);
  });

  it("não encontrado sem sugestão", async () => {
    const { registry } = setup();
    const { msg, replies } = fakeMessage("!cenario xyz");
    await registry.handle(msg);
    expect(replies[0].content).toBe("Não encontrei nenhum cenário com “xyz”.");
  });

  it("erro de leitura responde com mensagem amigável", async () => {
    const { registry } = setup({ list: vi.fn(async () => Promise.reject(new Error("offline"))) });
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { msg, replies } = fakeMessage("!cenario taverna");
    await registry.handle(msg);
    expect(replies[0].content).toBe("Não consegui ler o Grimório agora. Tente de novo em instantes.");
    spy.mockRestore();
  });

  it("ignora mensagens de bots e de outros comandos", async () => {
    const { registry, deps } = setup();
    await registry.handle(fakeMessage("!cenario taverna", "ch1", true).msg);
    await registry.handle(fakeMessage("!outra coisa").msg);
    await registry.handle(fakeMessage("cenario taverna").msg);
    expect(deps.list).not.toHaveBeenCalled();
  });

  it("aplica a espera de 3 s por canal", async () => {
    vi.useFakeTimers();
    const { registry, deps } = setup();
    await registry.handle(fakeMessage("!cenario taverna", "ch1").msg);
    await registry.handle(fakeMessage("!cenario taverna", "ch1").msg);
    await registry.handle(fakeMessage("!cenario taverna", "ch2").msg);
    expect(deps.list).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(3000);
    await registry.handle(fakeMessage("!cenario taverna", "ch1").msg);
    expect(deps.list).toHaveBeenCalledTimes(3);
  });

  it("recusa quando a fila está cheia", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const deps = {
      list: vi.fn(async () => scenarios),
      load: vi.fn(async () => {
        await gate;
        return { elements: [], characters: new Map() };
      }),
      render: vi.fn(() => Buffer.from("png")),
    };
    const command = createCenarioCommand({ ...deps, queueLimit: 2 });
    const msgs = Array.from({ length: 4 }, (_, i) => fakeMessage("!cenario taverna", `c${i}`));
    const runs = msgs.map((m) => command.run(m.msg, "taverna"));
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
    expect(msgs[3].replies[0]?.content).toBe("Estou ocupado desenhando outros mapas, tente de novo em instantes.");
    release();
    await Promise.all(runs);
    expect(msgs[0].replies[0].files).toBeDefined();
  });
});
