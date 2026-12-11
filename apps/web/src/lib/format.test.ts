import { extractToc } from "./format";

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
