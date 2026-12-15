import { ImageResponse } from "next/og";
import { api } from "@/lib/api";
import { nameParts } from "@/lib/names";
import { fetchAsDataUrl, OG, OG_SIZE, OgFrame, OgLogo } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "evervc.dev";
export const revalidate = 3600;

/**
 * Vista previa al compartir la portada (LinkedIn, WhatsApp, X…): foto, nombre, puesto y titular, todo del panel.
 * La heredan las páginas sin imagen propia (proyectos, blog).
 */
export default async function OgImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const p = (await api.portfolio(locale))?.profile;
  const photo = await fetchAsDataUrl(p?.avatarUrl);
  const name = p?.fullName ?? "evervc.dev";
  const headline = p?.headline ?? "";
  return new ImageResponse(
    (
      <OgFrame>
        <OgLogo />
        <div style={{ display: "flex", alignItems: "center", gap: 56 }}>
          {photo && (
            <img src={photo} alt="" width={260} height={325} style={{ width: 260, height: 325, objectFit: "cover", objectPosition: "top", borderRadius: 24, border: `2px solid ${OG.line}` }} />
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 18, flex: 1 }}>
            <div style={{ fontSize: name.length > 26 ? 58 : 68, fontWeight: 700, lineHeight: 1.05 }}>{photo ? name : nameParts(name).short || name}</div>
            {p?.role && <div style={{ fontSize: 30, color: OG.teal, fontFamily: "monospace" }}>{p.role}</div>}
            {headline && <div style={{ fontSize: 28, color: OG.muted, lineHeight: 1.35, maxWidth: 760 }}>{headline.length > 120 ? `${headline.slice(0, 117)}…` : headline}</div>}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: OG.muted }}>
          <span>{p?.location ?? ""}</span>
          <span style={{ fontFamily: "monospace" }}>evervc.dev</span>
        </div>
      </OgFrame>
    ),
    size,
  );
}
