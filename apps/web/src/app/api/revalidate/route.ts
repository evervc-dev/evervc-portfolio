import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";

/** Webhook que llama la API al publicar/editar contenido. Autenticado con secreto compartido. */
export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET ?? "";
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const ok = secret.length > 0 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { tags?: unknown };
  const tags = Array.isArray(body.tags) ? body.tags.filter((t): t is string => typeof t === "string" && t.length <= 256).slice(0, 20) : [];
  // expire: 0 → la caché se descarta al momento; con "max" la primera visita aún recibía la versión anterior.
  tags.forEach((t) => revalidateTag(t, { expire: 0 }));
  return Response.json({ revalidated: tags });
}
