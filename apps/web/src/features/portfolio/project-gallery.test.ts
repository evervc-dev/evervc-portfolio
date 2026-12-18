import { describe, expect, it } from "vitest";
import { MAX_TILES, tileSpans } from "./project-gallery";

describe("galería del proyecto", () => {
  it("la primera imagen siempre es la grande y la rejilla 4×2 queda completa", () => {
    const area = (s: string) => (s.includes("col-span-2") ? 2 : 1) * (s.includes("row-span-2") ? 2 : 1);
    for (let n = 2; n <= MAX_TILES; n++) {
      const spans = tileSpans(n);
      expect(spans).toHaveLength(n);
      expect(spans[0]).toContain("row-span-2");
      expect(spans.reduce((a, s) => a + area(s), 0)).toBe(8);
    }
  });
});
