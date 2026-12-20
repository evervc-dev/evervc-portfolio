import { describe, expect, it } from "vitest";
import { defaultPrivacyMd, fillPrivacy } from "./privacy";

describe("fillPrivacy", () => {
  it("pone el nombre y el correo como enlace mailto", () => {
    const out = fillPrivacy("Soy {name}, escríbeme a {email}.", { name: "Ana", email: "ana@example.com" }, "es");
    expect(out).toBe("Soy Ana, escríbeme a [ana@example.com](mailto:ana@example.com).");
  });

  it("sin correo remite al formulario de contacto", () => {
    expect(fillPrivacy("{email}", { name: "Ana" }, "es")).toBe("el formulario de contacto");
    expect(fillPrivacy("{email}", { name: "Ana", email: null }, "en")).toBe("the contact form");
  });

  it("el aviso por defecto no deja marcadores sin sustituir", () => {
    for (const l of ["es", "en"]) {
      const out = fillPrivacy(defaultPrivacyMd(l), { name: "Ana", email: "ana@example.com" }, l);
      expect(out).not.toMatch(/\{(name|email)\}/);
      expect(out).toMatch(/180/);
    }
  });

  it("sin IA no menciona a Google ni el chat, y nunca deja marcas internas", () => {
    for (const l of ["es", "en"]) {
      expect(defaultPrivacyMd(l, true)).toMatch(/Gemini/);
      expect(defaultPrivacyMd(l, false)).not.toMatch(/Gemini|Google|\bchat\b/i);
      for (const ai of [true, false]) expect(defaultPrivacyMd(l, ai)).not.toMatch(/\[\/?(sin-)?ia\]/);
    }
  });
});
