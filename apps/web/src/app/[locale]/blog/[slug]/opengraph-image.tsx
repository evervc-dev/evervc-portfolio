import { ImageResponse } from "next/og";
import { api } from "@/lib/api";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "evervc.dev";

/** Imagen OpenGraph generada por artículo con la marca: título grande, etiquetas y logo Stack. */
export default async function OgImage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const post = await api.post(slug, locale);
  const title = post?.title ?? "evervc.dev";
  const tags = post?.tags.slice(0, 3).map((t) => t.name) ?? [];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#070b16", color: "#e8ecf6", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg width="64" height="64" viewBox="0 0 64 64">
            <rect x="9" y="13" width="22" height="8" rx="4" fill="#5b8cff" />
            <rect x="9" y="28" width="15" height="8" rx="4" fill="#8fb0ff" />
            <rect x="9" y="43" width="22" height="8" rx="4" fill="#c9d8ff" />
            <path d="M36 17 L45 47 L54 17" fill="none" stroke="#5b8cff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 32, fontWeight: 700, letterSpacing: 4 }}>EVERVC</span>
          <span style={{ fontSize: 24, color: "#8fb0ff" }}>/dev</span>
        </div>
        <div style={{ fontSize: title.length > 60 ? 56 : 68, fontWeight: 700, lineHeight: 1.08, maxWidth: 1000 }}>{title}</div>
        <div style={{ display: "flex", gap: 12 }}>
          {tags.map((t) => <span key={t} style={{ fontSize: 24, padding: "8px 18px", borderRadius: 999, border: "2px solid #2b3a66", color: "#c9d8ff" }}>{t}</span>)}
        </div>
      </div>
    ),
    size,
  );
}
