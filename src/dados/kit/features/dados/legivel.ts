/** Uma linha do Rollem separada para leitura: o nome da rolagem, o total e a conta. */
export interface LinhaLegivel {
  rotulo: string | null;
  /** "19.281", "Sucesso!" ou "Falha!". */
  total: string;
  /** "2d8 (**8**, 5) + 5": os dados primeiro, e o que saiu em cada um entre parênteses. */
  conta: string;
}

const numero = new Intl.NumberFormat("pt-BR");

/**
 * Lê "'dano', ` 18 ` ⟵ [**8**, 5] 2d8 + 5" (o formato gravado, do Rollem). O que não é rolagem, como "2x 5" do
 * group#, devolve null. Este arquivo também vai para o bot (npm run sync-kit).
 */
export function lerLinha(linha: string): LinhaLegivel | null {
  const m = /^(?:'(.*?)', )?(?:` (.+?) `|\*\*(Success|Failure)!\*\*) ⟵ (.*)$/.exec(linha);
  if (!m) return null;
  const [, rotulo, valor, teste, resto] = m;
  const n = Number(valor);
  return {
    rotulo: rotulo || null,
    total: teste ? (teste === "Success" ? "Sucesso!" : "Falha!") : Number.isFinite(n) ? numero.format(n) : valor,
    conta: resto
      .replace(/\[([^\]]*)\] ?(\d+d(?:\d+|F)[a-z0-9!]*)/gi, "$2 ($1)")
      .replace(/ ⟵ /g, " · ")
      .trim(),
  };
}
