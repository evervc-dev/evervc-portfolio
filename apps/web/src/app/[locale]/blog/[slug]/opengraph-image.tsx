import { ImageResponse } from "next/og";
import { api } from "@/lib/api";
import { nameParts } from "@/lib/names";
import { OG, OG_SIZE, OgChip, OgFrame, OgLogo } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "evervc.dev";

/** Imagen OpenGraph por artículo: título grande, etiquetas, autor y logo Prompt. */
export default async function OgImage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const [post, data] = await Promise.all([api.post(slug, locale), api.portfolio(locale)]);
  const title = post?.title ?? "evervc.dev";
  const tags = post?.tags.slice(0, 3).map((t) => t.name) ?? [];
  const author = data?.profile.fullName ? nameParts(data.profile.fullName).short : "";
  return new ImageResponse(
    (
      <OgFrame>
        <OgLogo />
        <div style={{ fontSize: title.length > 60 ? 56 : 68, fontWeight: 700, lineHeight: 1.08, maxWidth: 1050 }}>{title}</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 12 }}>{tags.map((t) => <OgChip key={t}>{t}</OgChip>)}</div>
          {author && <span style={{ fontSize: 22, color: OG.muted }}>{author}</span>}
        </div>
      </OgFrame>
    ),
    size,
  );
}
