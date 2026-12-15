import { describe, expect, it } from "vitest";
import { isOptimizable } from "./media";

describe("isOptimizable", () => {
  it("optimiza solo el almacenamiento propio", () => {
    expect(isOptimizable("https://media.evervc.dev/public/covers/a.webp")).toBe(true);
    expect(isOptimizable("http://localhost:9000/devfolio-media/public/a.jpg")).toBe(true); // dev
  });
  it("las externas e inválidas se muestran sin optimizar", () => {
    expect(isOptimizable("https://www.baulphp.com/storage/uploads/posts/x-1200w.webp")).toBe(false);
    expect(isOptimizable("http://media.evervc.dev/a.jpg")).toBe(false);
    expect(isOptimizable("no es una url")).toBe(false);
  });
});
