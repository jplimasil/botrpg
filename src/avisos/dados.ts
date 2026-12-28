import { safe } from "../characters/embeds/format.js";

/** Uma rolagem da aba Dados do Grimório (`rolagens/{id}`). */
export interface RolagemBot {
  id: string;
  autor: string;
  personagem: string | null;
  /** Linhas já no formato do Rollem, separadas por "\n". */
  resultado: string;
  /** Milissegundos. */
  criadoEm: number;
  /** Rolada no próprio Discord: o bot já respondeu lá. */
  doDiscord: boolean;
}

/** "🎲 **Akira** (Ana): ` 13 ` ⟵ …"; com várias linhas, o nome vai em cima. */
export function linhasRolagem(r: Pick<RolagemBot, "autor" | "personagem" | "resultado">): string[] {
  const autor = safe(r.autor) || "Alguém";
  const nome = r.personagem === null ? `🎲 **${autor}**:` : `🎲 **${safe(r.personagem)}** (${autor}):`;
  const linhas = r.resultado.split("\n");
  return linhas.length === 1 ? [`${nome} ${linhas[0]}`] : [nome, ...linhas];
}

/** Posta cada rolagem nova uma vez. As feitas antes de o bot ligar ficam só no site. */
export function createDadosAnnouncer(send: (lines: string[]) => void) {
  let ultima: number | null = null;
  let vistas = new Set<string>();
  return {
    /** As últimas rolagens da mesa, em qualquer ordem. */
    update(lista: RolagemBot[]) {
      const maisNova = lista.reduce((n, r) => Math.max(n, r.criadoEm), ultima ?? 0);
      if (ultima !== null) {
        const desde = ultima;
        const novas = lista.filter((r) => !r.doDiscord && r.criadoEm >= desde && !vistas.has(r.id)).sort((a, b) => a.criadoEm - b.criadoEm);
        for (const r of novas) send(linhasRolagem(r));
      }
      ultima = maisNova;
      vistas = new Set(lista.map((r) => r.id));
    },
  };
}
