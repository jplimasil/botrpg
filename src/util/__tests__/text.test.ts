import { describe, expect, it } from "vitest";
import { clip } from "../text.js";

describe("clip", () => {
  it("mantém textos curtos e corta os longos com reticências", () => {
    expect(clip("Taverna", 60)).toBe("Taverna");
    expect(clip("a".repeat(61), 60)).toBe(`${"a".repeat(59)}…`);
    expect(clip("a".repeat(60), 60)).toHaveLength(60);
  });
});
