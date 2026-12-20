import { describe, expect, it } from "vitest";
import { inviteUrl } from "@/features/admin/inbox-api";
import { isEmail, localizeErrors } from "./public-form";

describe("formularios públicos", () => {
  it("isEmail acepta correos normales y rechaza texto suelto", () => {
    expect(isEmail(" ana@empresa.com ")).toBe(true);
    expect(isEmail("ana@empresa")).toBe(false);
    expect(isEmail("ana empresa.com")).toBe(false);
  });
  it("inviteUrl arma el enlace público sin barras dobles", () => {
    expect(inviteUrl("https://evervc.dev/", "abc_123")).toBe("https://evervc.dev/es/recommend/abc_123");
  });
});

describe("localizeErrors", () => {
  const msg = (k: string) => ({ email: "Enter a valid email", generic: "Could not send", invalid: "Check this field" })[k] ?? null;
  it("en español conserva los mensajes de la API", () => expect(localizeErrors({ name: "Máximo 120" }, "es", msg)).toEqual({ name: "Máximo 120" }));
  it("en inglés usa los de la web", () =>
    expect(localizeErrors({ email: "Correo no válido", name: "Máximo 120", _: "Espera" }, "en", msg)).toEqual({ email: "Enter a valid email", name: "Check this field", _: "Could not send" }));
});
