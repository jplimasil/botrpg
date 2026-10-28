import { describe, expect, it, vi } from "vitest";
import { createRegistry, type Command, type MessageLike } from "../registry.js";

function fakeMessage(content: string) {
  const msg: MessageLike = {
    author: { id: "u1", bot: false },
    content,
    channelId: "ch1",
    channel: { sendTyping: vi.fn(async () => undefined), send: vi.fn(async () => undefined) },
    reply: vi.fn(async () => undefined),
  };
  return msg;
}

const command = (over: Partial<Command> = {}): Command => ({
  name: "ajuda",
  aliases: ["comandos", "help"],
  usage: "!ajuda",
  description: "Mostra os comandos.",
  example: "!ajuda",
  run: vi.fn(async (message: MessageLike) => {
    await message.reply({ content: "oi @everyone" });
    await message.channel.send({ embeds: [{ title: "cont." }] });
  }),
  ...over,
});

describe("registry", () => {
  it("apelidos chamam o mesmo comando, sem diferenciar maiúsculas", async () => {
    const c = command();
    const registry = createRegistry([c], { cooldownMs: 0 });
    await registry.handle(fakeMessage("!HELP"));
    await registry.handle(fakeMessage("!comandos"));
    expect(c.run).toHaveBeenCalledTimes(2);
  });

  it("a espera por canal vale para o comando, qualquer que seja o apelido", async () => {
    const c = command();
    const registry = createRegistry([c], { cooldownMs: 3000 });
    await registry.handle(fakeMessage("!ajuda"));
    await registry.handle(fakeMessage("!help"));
    expect(c.run).toHaveBeenCalledTimes(1);
  });

  it("respostas e mensagens seguintes nunca mencionam ninguém", async () => {
    const msg = fakeMessage("!ajuda");
    await createRegistry([command()], { cooldownMs: 0 }).handle(msg);
    const none = { parse: [], repliedUser: false };
    expect(msg.reply).toHaveBeenCalledWith({ content: "oi @everyone", allowedMentions: none });
    expect(msg.channel.send).toHaveBeenCalledWith({ embeds: [{ title: "cont." }], allowedMentions: none });
  });
});
