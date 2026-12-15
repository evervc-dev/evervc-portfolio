import { describe, expect, it } from "vitest";
import { nameParts } from "./names";

describe("nameParts", () => {
  it("usa nombre + primer apellido en nombres completos hispanos", () => {
    expect(nameParts("Ever Samuel Vásquez Canales")).toEqual({ first: "Ever", short: "Ever Vásquez" });
  });
  it("respeta nombres cortos y vacíos", () => {
    expect(nameParts("Ever Vásquez")).toEqual({ first: "Ever", short: "Ever Vásquez" });
    expect(nameParts("")).toEqual({ first: "", short: "" });
  });
});
