import { describe, expect, it } from "vitest";
import { inviteUrl } from "@/features/admin/inbox-api";
import { isEmail } from "./public-form";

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
