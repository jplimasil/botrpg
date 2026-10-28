import { describe, expect, it } from "vitest";
import { bar, footer, num, plural, safe } from "../format.js";

describe("format", () => {
  it("números no formato brasileiro", () => {
    expect(num(1539787040)).toBe("1.539.787.040");
    expect(num(12.75)).toBe("12,75");
  });

  it("barra de 10 segmentos com atual/máximo", () => {
    expect(bar({ current: 80, max: 100 })).toBe("▰▰▰▰▰▰▰▰▱▱ 80/100");
    expect(bar({ current: 0, max: 10 })).toBe("▱▱▱▱▱▱▱▱▱▱ 0/10");
    expect(bar({ current: 10, max: 10 })).toBe("▰▰▰▰▰▰▰▰▰▰ 10/10");
    expect(bar({ current: 5, max: 0 })).toBe("▱▱▱▱▱▱▱▱▱▱ 5/0");
    expect(bar({ current: 16494949, max: 16494949 })).toBe("▰▰▰▰▰▰▰▰▰▰ 16.494.949/16.494.949");
  });

  it("protege markdown e corta textos longos", () => {
    expect(safe("*Aya*_ ~~x~~ ||y||")).toBe(String.raw`\*Aya\*\_ \~\~x\~\~ \|\|y\|\|`);
    expect(safe("[clique](https://x.y)")).toBe(String.raw`\[clique](https://x.y)`);
    expect(safe("  x  ")).toBe("x");
    expect(safe("Ele fala sozinho\nnão estou maluco\n\n  fim")).toBe("Ele fala sozinho não estou maluco fim");
    expect(safe(15000)).toBe("15.000");
    expect(safe(undefined)).toBe("");
    expect(safe("a".repeat(300))).toBe(`${"a".repeat(199)}…`);
    expect(safe("a".repeat(300), 150)).toBe(`${"a".repeat(149)}…`);
  });

  it("singular e plural", () => {
    expect(plural(1, "item", "itens")).toBe("1 item");
    expect(plural(0, "item", "itens")).toBe("0 itens");
    expect(plural(1200, "magia", "magias")).toBe("1.200 magias");
  });

  it("rodapé com os outros comandos do personagem", () => {
    expect(footer("Preccis", "status")).toBe("Grimório Arcano · !personagem Preccis · !inventario Preccis · !magias Preccis · !meusbuffs Preccis");
  });
});
