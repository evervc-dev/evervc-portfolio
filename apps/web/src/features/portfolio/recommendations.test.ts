import { describe, expect, it } from "vitest";
import { authorLine, initials } from "./recommendations";
import type { Recommendation } from "@/lib/types";

const rec = (p: Partial<Recommendation>): Recommendation => ({
  authorName: "Ana López", authorTitle: null, authorOrg: null, relationship: "TEACHER", quote: "x", avatarUrl: null, sourceUrl: null, givenOn: null, translated: false, ...p,
});

describe("recomendaciones", () => {
  it("iniciales de nombre y apellido", () => {
    expect(initials("Ana María López")).toBe("AL");
    expect(initials("  ana ")).toBe("A");
    expect(initials("")).toBe("");
  });

  it("cargo y organización; sin ellos, la relación", () => {
    expect(authorLine(rec({ authorTitle: "Docente", authorOrg: "UES" }), "Docente")).toBe("Docente · UES");
    expect(authorLine(rec({ authorOrg: " UES " }), "Docente")).toBe("UES");
    expect(authorLine(rec({}), "Cliente")).toBe("Cliente");
  });
});
