import { safe } from "../characters/embeds/format.js";
import { lerLinha } from "../dados/kit/features/dados/legivel.js";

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

/**
 * Quem rolou em cima, o total grande e a conta em letra pequena. Com várias rolagens juntas (N#, group#), cada uma
 * fica numa linha só.
 */
export function linhasRolagem(r: Pick<RolagemBot, "autor" | "personagem" | "resultado">): string[] {
  const autor = safe(r.autor) || "Alguém";
  const nome = r.personagem === null ? `🎲 **${autor}**` : `🎲 **${safe(r.personagem)}** (${autor})`;
  const linhas = r.resultado.split("\n");
  if (linhas.length === 1) {
    const l = lerLinha(linhas[0]);
    return l ? [nome, `### ${l.rotulo ?? "Total"}: ${l.total}`, `-# ${l.conta}`] : [nome, linhas[0]];
  }
  return [
    nome,
    ...linhas.map((linha) => {
      const l = lerLinha(linha);
      return l ? `${l.rotulo ? `${l.rotulo}: ` : ""}**${l.total}** ⟵ ${l.conta}` : linha;
    }),
  ];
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
