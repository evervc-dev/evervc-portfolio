import { afterEach, describe, expect, it, vi } from "vitest";
import { adminFetch } from "./admin-api";

const reply = (status: number, body: string | null) => vi.stubGlobal("fetch", vi.fn(async () => new Response(body, { status })));

describe("adminFetch", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("acepta respuestas correctas sin cuerpo (202 y 204)", async () => {
    reply(202, "");
    await expect(adminFetch("/admin/translations/run", { method: "POST" })).resolves.toBeUndefined();
    reply(204, null);
    await expect(adminFetch("/admin/x", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("lee el JSON y convierte los errores de la API", async () => {
    reply(200, '{"a":1}');
    await expect(adminFetch("/x")).resolves.toEqual({ a: 1 });
    reply(422, '{"detail":"Revisa esto","errors":{"text":"Falta"}}');
    await expect(adminFetch("/x")).rejects.toMatchObject({ status: 422, message: "Revisa esto", fieldErrors: { text: "Falta" } });
  });
});
