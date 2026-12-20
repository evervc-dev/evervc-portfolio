import { describe, expect, it } from "vitest";
import { EFFECTS } from "./effects";
import { inSeason, isQuietPage, resolveEffect } from "./resolve";

const day = (m: number, d: number) => new Date(2026, m - 1, d, 12);

describe("efectos de temporada", () => {
  it("la temporada incluye ambos extremos y puede cruzar el año", () => {
    const winter = { from: "12-01", to: "01-06" };
    expect([day(12, 1), day(12, 31), day(1, 1), day(1, 6)].every((d) => inSeason(winter, d))).toBe(true);
    expect([day(11, 30), day(1, 7), day(7, 1)].some((d) => inSeason(winter, d))).toBe(false);
    const october = { from: "10-24", to: "10-31" };
    expect(inSeason(october, day(10, 31))).toBe(true);
    expect(inSeason(october, day(11, 1))).toBe(false);
  });

  it("vacío o desconocido: ninguno; un id: siempre; auto: según la fecha", () => {
    expect(resolveEffect(null, day(12, 24))).toBeNull();
    expect(resolveEffect("no-existe", day(12, 24))).toBeNull();
    expect(resolveEffect("snow", day(7, 1))?.id).toBe("snow");
    expect(resolveEffect("auto", day(12, 24))?.id).toBe("snow");
    expect(resolveEffect("auto", day(7, 1))).toBeNull();
  });

  it("no hay efectos donde se lee o se escribe", () => {
    expect(["/blog/hola", "/recommend/abc", "/privacy"].every(isQuietPage)).toBe(true);
    expect(["/", "/blog", "/projects/x"].some(isQuietPage)).toBe(false);
  });

  it("cada efecto del catálogo es válido para la API y sin repetir", () => {
    for (const e of EFFECTS) {
      expect(e.id).toMatch(/^[a-z0-9-]{1,30}$/);
      expect(e.id).not.toBe("auto");
      expect(`${e.from} ${e.to}`).toMatch(/^(0[1-9]|1[0-2])-([0-2]\d|3[01]) (0[1-9]|1[0-2])-([0-2]\d|3[01])$/);
      expect(e.amount).toBeLessThanOrEqual(120);
    }
    expect(new Set(EFFECTS.map((e) => e.id)).size).toBe(EFFECTS.length);
  });
});
