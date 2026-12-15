import { describe, expect, it } from "vitest";
import { groupSkills } from "./stack-section";

describe("groupSkills", () => {
  it("agrupa respetando el orden de llegada de las categorías", () => {
    const s = (name: string, category: string) => ({ name, category, level: 3, icon: null });
    const groups = groupSkills([s("Java", "lenguajes"), s("Python", "lenguajes"), s("Spring Boot", "frameworks")]);
    expect(groups.map((g) => g.c)).toEqual(["lenguajes", "frameworks"]);
    expect(groups[0]!.items.map((i) => i.name)).toEqual(["Java", "Python"]);
  });
});
