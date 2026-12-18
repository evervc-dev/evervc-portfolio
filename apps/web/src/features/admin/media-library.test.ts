import { describe, expect, it } from "vitest";
import { applyFilter, deletable, formatBytes, resultMessage, summarize, type MediaFile } from "./media-library";

const f = (name: string, size: number, used: boolean, recent = false): MediaFile => ({
  key: `public/x/${name}`, url: `http://minio/${name}`, folder: "x", name, size, lastModified: "2026-12-01T00:00:00Z",
  usedBy: used ? ["Perfil · foto"] : [], used, recent,
});

describe("biblioteca de archivos", () => {
  const files = [f("a.jpg", 1000, true), f("b.jpg", 2048, false), f("c.png", 500, false, true)];

  it("solo deja borrar lo que no se usa y no es reciente", () => {
    expect(files.map(deletable)).toEqual([false, true, false]);
  });

  it("resume tamaños y lo que se puede borrar", () => {
    const s = summarize(files);
    expect(s).toMatchObject({ count: 3, bytes: 3548, removableBytes: 2048, unused: 2 });
    expect(s.removable.map((x) => x.name)).toEqual(["b.jpg"]);
  });

  it("filtra por uso", () => {
    expect(applyFilter(files, "USED").map((x) => x.name)).toEqual(["a.jpg"]);
    expect(applyFilter(files, "UNUSED").map((x) => x.name)).toEqual(["b.jpg", "c.png"]);
    expect(applyFilter(files, "ALL")).toHaveLength(3);
  });

  it("formatea bytes", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(5.5 * 1024 * 1024)).toBe("5,5 MB");
  });

  it("explica lo borrado y lo omitido", () => {
    const m = resultMessage({ deleted: ["public/x/b.jpg"], skipped: [{ key: "public/x/a.jpg", reason: "En uso: Perfil · foto" }], freedBytes: 2048 });
    expect(m.ok).toBe("Se borró 1 archivo (2 KB liberados)");
    expect(m.warn).toBe("No se borró 1 archivo: a.jpg (En uso: Perfil · foto)");
  });
});
