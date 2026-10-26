import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { toRenderablePortrait } from "../portraits.js";

async function dataUrl(format: "webp" | "png" | "avif"): Promise<string> {
  const buf = await sharp({ create: { width: 8, height: 8, channels: 3, background: { r: 200, g: 30, b: 30 } } })
    .toFormat(format)
    .toBuffer();
  return `data:image/${format};base64,${buf.toString("base64")}`;
}

function opaquePixels(href: string): number {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><image href="${href}" width="16" height="16"/></svg>`;
  const px = new Resvg(svg).render().pixels;
  let n = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i]) n++;
  return n;
}

describe("toRenderablePortrait", () => {
  it("converte WebP (que o resvg não lê) para PNG desenhável", async () => {
    const webp = await dataUrl("webp");
    expect(opaquePixels(webp)).toBe(0);
    const out = await toRenderablePortrait(webp);
    expect(out?.startsWith("data:image/png;base64,")).toBe(true);
    expect(opaquePixels(out!)).toBe(16 * 16);
  });

  it("converte AVIF também", async () => {
    const out = await toRenderablePortrait(await dataUrl("avif"));
    expect(out?.startsWith("data:image/png;base64,")).toBe(true);
  });

  it("mantém PNG como está", async () => {
    const png = await dataUrl("png");
    expect(await toRenderablePortrait(png)).toBe(png);
  });

  it("descarta o que não é data URL de imagem ou não decodifica", async () => {
    expect(await toRenderablePortrait(undefined)).toBeUndefined();
    expect(await toRenderablePortrait("https://evil.example/x.png")).toBeUndefined();
    expect(await toRenderablePortrait("data:image/webp;base64,AAAA")).toBeUndefined();
  });
});
