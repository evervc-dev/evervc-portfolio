import { describe, expect, it } from "vitest";
import { errorsBySection, groupBySection } from "./form-page";
import type { Field, FormSection } from "./fields";

const sections: FormSection[] = [{ id: "a", title: "A" }, { id: "b", title: "B" }];
const fields: Field[] = [
  { key: "title", label: "Título", type: "text" },
  { key: "start", label: "Inicio", type: "date", section: "b", half: true },
  { key: "end", label: "Fin", type: "date", section: "b", half: true },
  { key: "slug", label: "Slug", type: "text", section: "a" },
];

describe("formulario por secciones", () => {
  it("agrupa en el orden de las secciones; sin section va a la primera", () => {
    const g = groupBySection(fields, sections);
    expect(g.map((s) => s.fields.map((f) => f.key))).toEqual([["title", "slug"], ["start", "end"]]);
  });

  it("cuenta los errores de cada sección", () => {
    expect(errorsBySection(fields, sections, { title: "x", end: "y", start: "z" })).toEqual({ a: 1, b: 2 });
    expect(errorsBySection(fields, sections, {})).toEqual({});
  });
});
