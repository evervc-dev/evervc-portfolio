import { complete, run, type TerminalContext } from "./commands";

const ctx = (over: Partial<TerminalContext> = {}): TerminalContext => ({
  locale: "es",
  index: {
    projects: [{ slug: "evervc-dev", title: "evervc.dev", summary: "Portafolio", techStack: ["Java", "Next.js"], coverImageUrl: null, category: "x", featured: true, repoUrl: null, liveUrl: null, health: { state: "UP", latencyMs: 10, checkedAt: null } }],
    posts: [],
  },
  navigate: vi.fn(), setTheme: vi.fn(), setLocale: vi.fn(), ask: vi.fn(), exit: vi.fn(),
  ...over,
});

describe("terminal", () => {
  it("lista proyectos con su estado", () => {
    expect(run("ls projects", ctx())).toEqual([{ kind: "out", text: expect.stringContaining("evervc-dev") }]);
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

  it("autocompleta comandos y slugs", () => {
    expect(complete("neo", null)).toBe("neofetch ");
    expect(complete("cat ev", ctx().index)).toBe("cat evervc-dev");
  });
});
