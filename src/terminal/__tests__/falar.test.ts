import { PassThrough } from "node:stream";
import { describe, expect, it, vi } from "vitest";
import { startTerminal } from "../falar.js";

const flush = () => new Promise((r) => setImmediate(r));

function setup() {
  const input = new PassThrough();
  const send = vi.fn(async (_content: string) => {});
  const log = vi.fn();
  const stop = startTerminal({ input, send, log });
  return { input, send, log, stop };
}

describe("startTerminal", () => {
  it("manda cada linha digitada para o canal", async () => {
    const { input, send } = setup();
    input.write("Olá, aventureiros!\n");
    input.write("A sessão começa às 20h\n");
    await flush();
    expect(send.mock.calls.map((c) => c[0])).toEqual(["Olá, aventureiros!", "A sessão começa às 20h"]);
  });

  it("ignora linhas vazias e tira espaços das pontas", async () => {
    const { input, send } = setup();
    input.write("   \n\n  oi  \n");
    await flush();
    expect(send.mock.calls.map((c) => c[0])).toEqual(["oi"]);
  });

  it("corta mensagens maiores que o limite do Discord", async () => {
    const { input, send } = setup();
    input.write(`${"a".repeat(2500)}\n`);
    await flush();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toHaveLength(2000);
  });

  it("avisa no terminal quando o envio falha, sem derrubar", async () => {
    const { input, send, log } = setup();
    send.mockRejectedValueOnce(new Error("sem permissão"));
    input.write("teste\n");
    await flush();
    expect(log).toHaveBeenCalledWith(expect.stringContaining("sem permissão"));
  });

  it("para de ler depois de desligado", async () => {
    const { input, send, stop } = setup();
    stop();
    input.write("depois\n");
    await flush();
    expect(send).not.toHaveBeenCalled();
  });
});
