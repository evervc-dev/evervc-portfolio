import { complete, run, type TerminalContext } from "./commands";

const ctx = (over: Partial<TerminalContext> = {}): TerminalContext => ({
  locale: "es", ai: true,
  index: {
    projects: [{ slug: "evervc-dev", title: "evervc.dev", summary: "Portafolio", techStack: ["Java", "Next.js"], coverImageUrl: null, category: "x", featured: true, repoUrl: null, liveUrl: null, health: { state: "UP", latencyMs: 10, checkedAt: null } }],
    posts: [],
  },
  navigate: vi.fn(), setTheme: vi.fn(), setLocale: vi.fn(), ask: vi.fn(), exit: vi.fn(),
  ...over,
});

describe("terminal", () => {
  it("lista proyectos con su estado", () => {
    expect(run("ls projects", ctx())).toEqual([{ kind: "row", text: "evervc-dev", aside: expect.any(String) }]);
    // help: filas de dos columnas (sin relleno con espacios, que se desalineaba en móvil)
    const help = run("help", ctx()) as { kind: string; text: string; aside?: string }[];
    expect(help.every((l) => l.kind === "row" && l.aside)).toBe(true);
    expect(help.map((l) => l.text)).toContain("help");
  });

  it("en inglés no queda texto en español", () => {
    const en = (c: string) => JSON.stringify(run(c, ctx({ locale: "en" })));
    const all = ["help", "whoami", "ls posts", "cat x", "open x", "ask", "ask hi", "theme", "theme dark", "sudo", "rm", "hack"].map(en).join(" ");
    expect(all).not.toMatch(/[áéíóúñ¿¡]|\b(uso|abriendo|tema|comando|proyecto|permiso)\b/i);
    expect(en("ask")).toContain("usage: ask <question>");
  });

  it("open navega y cierra la terminal", () => {
    const c = ctx();
    run("open evervc-dev", c);
    expect(c.navigate).toHaveBeenCalledWith("/projects/evervc-dev");
    expect(c.exit).toHaveBeenCalled();
  });

  it("valida argumentos y comandos desconocidos", () => {
    expect(run("theme blue", ctx())[0]).toMatchObject({ kind: "err" });
    expect(run("hack", ctx())[0]).toMatchObject({ kind: "err" });
    expect(run("clear", ctx())).toBe("clear");
  });

  it("ask delega en el asistente", () => {
    const c = ctx();
    run("ask qué es pgvector", c);
    expect(c.ask).toHaveBeenCalledWith("qué es pgvector");
  });

  it("sin IA, «ask» no existe", () => {
    const c = ctx({ ai: false });
    expect(JSON.stringify(run("help", c))).not.toContain("ask");
    expect(run("ask hola", c)[0]).toMatchObject({ kind: "err" });
    expect(c.ask).not.toHaveBeenCalled();
    expect(complete("as", null, false)).toBe("as");
    expect(JSON.stringify(run("neofetch", c))).not.toContain("spring-ai");
  });

  it("autocompleta comandos y slugs", () => {
    expect(complete("neo", null)).toBe("neofetch ");
    expect(complete("cat ev", ctx().index)).toBe("cat evervc-dev");
  });
});
