import { gunzipSync } from "node:zlib";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("../../avisos/listen.js", () => ({ listenCollection: vi.fn() }));
import { createBackupCommand } from "../../commands/backup.js";
import type { MessageLike, ReplyOptions } from "../../commands/registry.js";
import { createBackup, type MensagemBackup } from "../backup.js";
import type { Dados } from "../kit/features/backup/arquivo.js";
import { createFimDeJogo } from "../start.js";

const agora = new Date("2026-12-31T05:14:00Z");
function setup(docs: Record<string, Dados> = { "characters/akira": { name: "Akira" }, "missoes/m1": { criadoEm: { toDate: () => agora } } }) {
  let guardado: string | null = null;
  const enviar = vi.fn(async (_: MensagemBackup) => {});
  const banco = new Map(Object.entries(docs));
  const marca = { ler: async () => guardado, gravar: async (h: string) => void (guardado = h) };
  return { banco, enviar, backup: createBackup({ ler: async () => new Map(banco), marca, enviar, agora: () => agora }) };
}

describe("cópia de segurança", () => {
  it("posta um arquivo que abre de volta igual, com as datas marcadas", async () => {
    const { backup, enviar } = setup();
    expect(await backup.fazer()).toBe("enviado");
    const [{ content, files }] = enviar.mock.calls[0];
    expect(content).toContain("1 ficha · 0 raças e classes · 1 missão");
    expect(files[0].name).toBe("altair-2026-12-31-0214.json.gz");
    expect(JSON.parse(gunzipSync(files[0].attachment).toString())).toEqual({
      formato: "altair-backup",
      versao: 1,
      criadoEm: agora.toISOString(),
      docs: { "characters/akira": { name: "Akira" }, "missoes/m1": { criadoEm: { __data: agora.toISOString() } } },
    });
  });

  it("não repete se nada mudou; mudou, posta de novo", async () => {
    const { backup, banco, enviar } = setup();
    expect(await Promise.all([backup.fazer(), backup.fazer()])).toEqual(["enviado", "igual"]);
    banco.set("characters/akira", { name: "Akira", level: 2 });
    expect(await backup.fazer()).toBe("enviado");
    expect(enviar).toHaveBeenCalledTimes(2);
  });

  it("se o envio falhar, a próxima tenta de novo", async () => {
    const { backup, enviar } = setup();
    enviar.mockRejectedValueOnce(new Error("offline"));
    await expect(backup.fazer()).rejects.toThrow("offline");
    expect(await backup.fazer()).toBe("enviado");
  });

  it("banco vazio não vira cópia", async () => {
    const { backup, enviar } = setup({});
    await expect(backup.fazer()).rejects.toThrow("nenhuma ficha");
    expect(enviar).not.toHaveBeenCalled();
  });
});

describe("!backup", () => {
  it("responde o que aconteceu, sem mandar o arquivo no canal de quem pediu", async () => {
    const reply = vi.fn(async (_: ReplyOptions) => {});
    const msg = { reply } as unknown as MessageLike;
    const fazer = vi.fn().mockResolvedValueOnce("enviado").mockResolvedValueOnce("igual").mockRejectedValueOnce(new Error("x"));
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    const cmd = createBackupCommand({ fazer });
    for (let i = 0; i < 3; i++) await cmd.run(msg, "");
    expect(reply.mock.calls.map(([o]) => o.content!.slice(0, 20))).toEqual(["💾 Cópia de segurança", "💾 Nada mudou desde a", "⚠️ Não consegui fazer"].map((t) => t.slice(0, 20)));
    expect(reply.mock.calls.every(([o]) => !o.files)).toBe(true);
    erro.mockRestore();
  });
});

describe("fim do jogo", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  it("uma cópia só, depois que as fichas ficam quietas", () => {
    const fazer = vi.fn();
    const fim = createFimDeJogo(fazer, 1000);
    fim.mudou();
    vi.advanceTimersByTime(900);
    fim.mudou();
    vi.advanceTimersByTime(900);
    expect(fazer).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(fazer).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(5000);
    expect(fazer).toHaveBeenCalledTimes(1);
  });
});
