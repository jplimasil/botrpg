import sharp from "sharp";

/** Formatos que o resvg desenha direto; o resto (WebP, AVIF, GIF…) é convertido para PNG. */
const NATIVE = /^data:image\/(png|jpe?g);base64,/i;
const DATA_IMAGE = /^data:image\/[a-z0-9.+-]+;base64,(.*)$/is;
const MAX_SIDE = 256;

/** Retrato pronto para o resvg: PNG/JPEG passam como estão, outros formatos viram PNG; inválido → undefined. */
export async function toRenderablePortrait(retrato: string | undefined): Promise<string | undefined> {
  if (!retrato) return undefined;
  if (NATIVE.test(retrato)) return retrato;
  const match = DATA_IMAGE.exec(retrato);
  if (!match) return undefined;
  try {
    const png = await sharp(Buffer.from(match[1], "base64"))
      .resize(MAX_SIDE, MAX_SIDE, { fit: "inside", withoutEnlargement: true })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return undefined;
  }
}
