import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApiError, messageFor } from "./admin-api";
import { FormField } from "./form-field";
import { validatePost } from "./post-editor";
import { validate, type Field } from "./resource-manager";

const experience: Field[] = [
  { key: "company", label: "Empresa", type: "text", required: true, maxLength: 120 },
  { key: "role", label: "Rol", type: "localized", required: true },
  { key: "startDate", label: "Inicio", type: "date", required: true },
  { key: "endDate", label: "Fin", type: "date", after: "startDate" },
  { key: "credentialUrl", label: "URL", type: "url" },
  { key: "level", label: "Nivel", type: "number", min: 1, max: 5 },
];

describe("validate (formularios del portafolio)", () => {
  it("marca cada obligatorio vacío con su mensaje", () => {
    expect(validate(experience, { company: " ", role: { en: "Dev" } })).toEqual({
      company: "Este campo es obligatorio", role: "Escribe el texto en español", startDate: "Este campo es obligatorio",
    });
  });

  it("detecta fin anterior al inicio, URL no http y número fuera de rango", () => {
    const e = validate(experience, { company: "ACME", role: { es: "Dev" }, startDate: "2024-05-01", endDate: "2024-01-01", credentialUrl: "javascript:alert(1)", level: 7 });
    expect(e.endDate).toBe("No puede ser anterior a «Inicio»");
    expect(e.credentialUrl).toMatch(/https:\/\//);
    expect(e.level).toBe("Debe estar entre 1 y 5");
  });

  it("acepta un registro válido", () => {
    expect(validate(experience, { company: "ACME", role: { es: "Dev" }, startDate: "2024-01-01", endDate: null, credentialUrl: "https://x.dev/c/1", level: 3 })).toEqual({});
  });
});

describe("validatePost", () => {
  const base = { title: "Hola", slug: "", excerpt: "", seoDescription: "", contentMd: "", coverImageUrl: "", tags: "", locale: "es" as const, translationKey: null };
  it("exige título y limita longitudes", () => {
    expect(validatePost({ ...base, title: "  " })).toEqual({ title: "Escribe el título" });
    expect(validatePost({ ...base, seoDescription: "x".repeat(171), coverImageUrl: "foto.png" })).toEqual({
      seoDescription: "Máximo 170 caracteres (llevas 171)", coverImageUrl: expect.stringMatching(/https:\/\//),
    });
  });
});

describe("errores de la API", () => {
  it("no muestra 'Internal Server Error' ni 'Bad Request' a secas", () => {
    expect(messageFor(500, "Internal Server Error")).toMatch(/Error interno de la API \(500\)/);
    expect(messageFor(400, "Bad Request")).toBe("Los datos enviados no tienen el formato esperado");
    expect(messageFor(422, "Revisa el campo marcado")).toBe("Revisa el campo marcado");
  });

  it("normaliza las claves de errores por campo", () => {
    const e = new ApiError(422, "x", { errors: { "tags[0].<list element>": "Máximo 60", slug: "Ya existe" } });
    expect(e.fieldErrors).toEqual({ tags: "Máximo 60", slug: "Ya existe" });
  });
});

describe("FormField", () => {
  it("enlaza etiqueta, obligatorio, ayuda y error con el control", () => {
    render(<FormField label="Empresa" required hint="Nombre legal" error="Este campo es obligatorio">{(a) => <input {...a} />}</FormField>);
    const input = screen.getByLabelText(/Empresa/);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-required")).toBe("true");
    const described = input.getAttribute("aria-describedby")!.split(" ").map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(["Este campo es obligatorio", "Nombre legal"]);
    fireEvent.change(input, { target: { value: "x" } });
  });
});

describe("repositorios y galería del proyecto", () => {
  const fields: Field[] = [
    { key: "repositories", label: "Repositorios", type: "links", max: 2, addLabel: "Añadir" },
    { key: "gallery", label: "Galería", type: "gallery", max: 2, folder: "gallery" },
  ];
  it("acepta listas vacías y válidas", () => {
    expect(validate(fields, {})).toEqual({});
    expect(validate(fields, { repositories: [{ label: "Repositorio Backend", url: "https://github.com/a/b" }], gallery: [{ url: "https://x.dev/1.png", caption: "" }] })).toEqual({});
  });
  it("señala la fila con problema", () => {
    const e = validate(fields, {
      repositories: [{ label: "", url: "https://github.com/a" }, { label: "Front", url: "github.com/b" }],
      gallery: [{ url: "", caption: "" }],
    });
    expect(e.repositories).toMatch(/^N\.º 2: /);
    expect(e.gallery).toBe("Falta subir la imagen 1");
    expect(validate(fields, { repositories: [1, 2, 3].map(() => ({ label: "", url: "https://g.com" })) }).repositories).toBe("Máximo 2");
  });
});

describe("idiomas (pares)", () => {
  const fields: Field[] = [{ key: "languages", label: "Idiomas", type: "pairs", max: 2, nameMax: 10, levelMax: 5, namePlaceholder: "", levelPlaceholder: "", addLabel: "" }];
  it("pide el nombre y respeta los máximos", () => {
    expect(validate(fields, { languages: [{ name: "Inglés", level: "B1" }] })).toEqual({});
    expect(validate(fields, { languages: [{ name: "Inglés", level: "" }, { name: " ", level: "B1" }] }).languages).toBe("Falta el nombre del n.º 2");
    expect(validate(fields, { languages: [{ name: "Inglés", level: "Avanzado" }] }).languages).toBe("N.º 1: el nivel admite máximo 5 caracteres");
    expect(validate(fields, { languages: [{ name: "a", level: "" }, { name: "b", level: "" }, { name: "c", level: "" }] }).languages).toBe("Máximo 2");
  });
});
