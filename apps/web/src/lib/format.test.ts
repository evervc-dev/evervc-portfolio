import { extractToc, formatMonthYear } from "./format";

describe("extractToc", () => {
  it("ignora encabezados dentro de bloques de código y desduplica ids", () => {
    const md = "## Intro\n```bash\n## no\n```\n### Paso 1\n## Intro";
    expect(extractToc(md)).toEqual([
      { depth: 2, text: "Intro", id: "intro" },
      { depth: 3, text: "Paso 1", id: "paso-1" },
      { depth: 2, text: "Intro", id: "intro-1" },
    ]);
  });
});

describe("formatMonthYear", () => {
  it("no corre el día 1 al mes anterior por la zona horaria", () => {
    expect(formatMonthYear("2025-02-01", "es")).toMatch(/feb/);
    expect(formatMonthYear("2025-09-22", "es")).toMatch(/sept?/);
  });
  it("un 1 de enero se muestra solo con el año", () => {
    expect(formatMonthYear("2021-01-01", "es")).toBe("2021");
  });
  it("vacío sin fecha", () => {
    expect(formatMonthYear(null, "es")).toBe("");
  });
});
