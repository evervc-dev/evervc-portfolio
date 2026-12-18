import { describe, expect, it } from "vitest";
import { sectionOrder } from "./site";

describe("sectionOrder", () => {
  it("sin ajustes usa el orden por defecto", () => {
    expect(sectionOrder(undefined)).toEqual(["about", "projects", "stack", "experience", "recommendations", "blog"]);
  });
  it("respeta el orden, quita las ocultas y añade al final las que falten", () => {
    expect(sectionOrder([{ key: "blog", visible: true }, { key: "about", visible: false }, { key: "x", visible: true }, { key: "blog", visible: false }]))
      .toEqual(["blog", "projects", "stack", "experience", "recommendations"]);
  });
});
