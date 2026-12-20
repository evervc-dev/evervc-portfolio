import { describe, expect, it } from "vitest";
import { localizedPath } from "./localized-path";
import { sourceHref } from "@/features/chat/source-link";

describe("localizedPath", () => {
  it("conserva la ruta fuera de los artículos", () => {
    expect(localizedPath("/projects/ruta-sv", null)).toBe("/projects/ruta-sv");
    expect(localizedPath("/blog", null)).toBe("/blog");
    expect(localizedPath("/", null)).toBe("/");
  });
  it("un artículo va a su traducción, o al listado si no la tiene", () => {
    expect(localizedPath("/blog/hola", "https://evervc.dev/en/blog/hello")).toBe("/blog/hello");
    expect(localizedPath("/blog/hola", undefined)).toBe("/blog");
  });
});

describe("sourceHref", () => {
  it("lleva las fuentes del perfil y los proyectos al idioma actual", () => {
    expect(sourceHref({ type: "PROFILE", url: "/es#about" }, "en")).toBe("/en#about");
    expect(sourceHref({ type: "PROJECT", url: "/es/projects/x" }, "en")).toBe("/en/projects/x");
  });
  it("no cambia los artículos: su versión en el otro idioma tiene otra dirección", () => {
    expect(sourceHref({ type: "POST", url: "/es/blog/hola" }, "en")).toBe("/es/blog/hola");
  });
});
