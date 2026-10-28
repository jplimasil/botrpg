import { ButtonStyle } from "discord.js";
import { describe, expect, it, vi } from "vitest";
import { preccis, status } from "../../characters/embeds/__tests__/fixtures.js";
import { normalizeCharacter } from "../../characters/kit/lib/normalizeCharacter.js";
import { createCharacterButtons, createCharacterCommands, viewButtons, type ButtonClickLike } from "../personagem.js";
import { createRegistry, type MessageLike, type ReplyOptions } from "../registry.js";

const aya = normalizeCharacter({ id: "a1", name: "Aya", retrato: "data:image/webp;base64,xx" });
const PNG = Buffer.from("png");

function setup() {
  const deps = {
    list: vi.fn(async () => [preccis, aya]),
    loadStatus: vi.fn(async () => status),
    portrait: vi.fn(async (r: string | undefined) => (r ? PNG : undefined)),
  };
  const click = async (customId: string) => {
    const edits: ReplyOptions[] = [];
    const followUps: ReplyOptions[] = [];
    const c: ButtonClickLike = {
      customId,
      deferUpdate: vi.fn(async () => undefined),
      editReply: vi.fn(async (o: ReplyOptions) => void edits.push(o)),
      followUp: vi.fn(async (o: ReplyOptions) => void followUps.push(o)),
    };
    const handled = await createCharacterButtons(deps)(c);
    return { handled, edits, followUps, c };
  };
  return { deps, click };
}

const labels = (rows?: ReplyOptions["components"]) => rows?.[0].components.map((b) => ("label" in b ? b.label : undefined));

describe("botões dos cartões", () => {
  it("uma linha com as cinco telas; a atual fica destacada e desativada", () => {
    const [row] = viewButtons("a1", "status");
    expect(labels([row])).toEqual(["Ficha", "Status", "Inventário", "Magias", "Buffs"]);
    const status = row.components[1];
    expect(status).toMatchObject({ custom_id: "ficha:status:a1", style: ButtonStyle.Primary, disabled: true });
    expect(row.components[0]).toMatchObject({ custom_id: "ficha:personagem:a1", style: ButtonStyle.Secondary, disabled: false });
  });

  it("os comandos de personagem respondem já com os botões", async () => {
    const replies: ReplyOptions[] = [];
    const msg: MessageLike = {
      author: { id: "u1", bot: false },
      content: "!personagem aya",
      channelId: "ch1",
      channel: { sendTyping: vi.fn(async () => undefined), send: vi.fn(async () => undefined) },
      reply: vi.fn(async (o: ReplyOptions) => void replies.push(o)),
    };
    const { deps } = setup();
    await createRegistry(createCharacterCommands(deps), { cooldownMs: 0 }).handle(msg);
    expect(labels(replies[0].components)).toEqual(["Ficha", "Status", "Inventário", "Magias", "Buffs"]);
    expect(replies[0].components?.[0].components[0]).toMatchObject({ disabled: true });
  });

  it("clicar troca o conteúdo da mensagem, com o retrato novo e os botões atualizados", async () => {
    const { click, deps } = setup();
    const { handled, edits, c } = await click("ficha:inventario:a1");
    expect(handled).toBe(true);
    expect(c.deferUpdate).toHaveBeenCalled();
    expect(deps.list).toHaveBeenCalled();
    expect(edits[0].embeds?.[0].title).toBe("🎒 Inventário — Aya");
    expect(edits[0].attachments).toEqual([]);
    expect(edits[0].files).toEqual([{ attachment: PNG, name: "retrato.png" }]);
    expect(edits[0].components?.[0].components[2]).toMatchObject({ disabled: true });
  });

  it("sem retrato, o anexo antigo é retirado", async () => {
    const { click } = setup();
    const { edits } = await click("ficha:status:p1");
    expect(edits[0].embeds?.[0].title).toBe("📊 Status — Preccis");
    expect(edits[0].attachments).toEqual([]);
    expect(edits[0].files).toBeUndefined();
  });

  it("personagem apagado e erro de leitura avisam só quem clicou", async () => {
    const { click, deps } = setup();
    const gone = await click("ficha:magias:zz");
    expect(gone.edits).toEqual([]);
    expect(gone.followUps).toEqual([{ content: "Esse personagem não está mais no Grimório.", ephemeral: true }]);

    deps.list.mockRejectedValueOnce(new Error("rede"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failed = await click("ficha:magias:a1");
    expect(failed.followUps[0]).toMatchObject({ ephemeral: true, content: expect.stringMatching(/^Não consegui ler o Grimório/) });
  });

  it("botões de outros lugares não são tratados", async () => {
    const { click } = setup();
    for (const id of ["outro:status:a1", "ficha:desconhecida:a1", "ficha:status"]) {
      const r = await click(id);
      expect(r.handled).toBe(false);
      expect(r.c.deferUpdate).not.toHaveBeenCalled();
    }
  });
});
