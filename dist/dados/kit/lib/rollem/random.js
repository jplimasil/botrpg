// Copiado de necromancer-interactive-grimoire (src/lib/rollem/random.ts) — não editar; rode npm run sync-kit
const FAIXA = 2 ** 32;
/** Inteiro uniforme de 0 a `max` − 1 com o sorteio criptográfico do navegador (como o `randomInt` do Node). */
export function randomInt(max) {
    if (!Number.isInteger(max) || max < 1 || max > FAIXA)
        throw new RangeError("Dado com faces demais.");
    // Descarta a sobra do topo: sem isto, os números baixos sairiam um pouco mais.
    const teto = FAIXA - (FAIXA % max);
    const buf = new Uint32Array(1);
    do
        crypto.getRandomValues(buf);
    while (buf[0] >= teto);
    return buf[0] % max;
}
