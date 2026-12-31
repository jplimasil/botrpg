const numero = new Intl.NumberFormat("pt-BR");
/**
 * Lê "'dano', ` 18 ` ⟵ [**8**, 5] 2d8 + 5" (o formato gravado, do Rollem). O que não é rolagem, como "2x 5" do
 * group#, devolve null. Este arquivo também vai para o bot (npm run sync-kit).
 */
export function lerLinha(linha) {
    const m = /^(?:'(.*?)', )?(?:` (.+?) `|\*\*(Success|Failure)!\*\*) ⟵ (.*)$/.exec(linha);
    if (!m)
        return null;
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
