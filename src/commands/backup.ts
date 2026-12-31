import type { Backup } from "../backup/backup.js";
import type { Command } from "./registry.js";

/** !backup: a cópia de segurança na hora. O arquivo vai sempre para o canal de backup, nunca para onde foi pedido. */
export function createBackupCommand(backup: Backup): Command {
  return {
    name: "backup",
    aliases: ["fimdejogo"],
    usage: "!backup",
    description: "Guarda agora uma cópia de segurança no canal de backup. Também funciona como !fimdejogo.",
    example: "!backup",
    cooldownMs: 30_000,
    async run(message) {
      try {
        const r = await backup.fazer();
        await message.reply({ content: r === "enviado" ? "💾 Cópia de segurança guardada no canal de backup." : "💾 Nada mudou desde a última cópia: ela já está no canal de backup." });
      } catch (err) {
        console.error("Falha na cópia de segurança:", err);
        await message.reply({ content: "⚠️ Não consegui fazer a cópia de segurança. Tente de novo daqui a pouco, ou baixe pelo site." });
      }
    },
  };
}
