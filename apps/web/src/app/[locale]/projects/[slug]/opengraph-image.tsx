import { ImageResponse } from "next/og";
import { api } from "@/lib/api";
import { nameParts } from "@/lib/names";
import { OG, OG_SIZE, OgChip, OgFrame, OgLogo } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Proyecto · evervc.dev";
export const revalidate = 3600;

/** Vista previa de un proyecto: categoría, título, resumen y stack. */
export default async function OgImage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const [project, data] = await Promise.all([api.project(slug, locale), api.portfolio(locale)]);
  const title = project?.title ?? "evervc.dev";
  const summary = project?.summary ?? "";
  const author = data?.profile.fullName ? nameParts(data.profile.fullName).short : "";
  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <OgLogo />
          {project?.category && <span style={{ fontSize: 22, fontFamily: "monospace", letterSpacing: 4, color: OG.muted, textTransform: "uppercase" }}>{project.category}</span>}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: title.length > 48 ? 56 : 68, fontWeight: 700, lineHeight: 1.06, maxWidth: 1050 }}>{title}</div>
          {summary && <div style={{ fontSize: 28, color: OG.muted, lineHeight: 1.35, maxWidth: 1000 }}>{summary.length > 140 ? `${summary.slice(0, 137)}…` : summary}</div>}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 12 }}>{project?.techStack.slice(0, 4).map((s) => <OgChip key={s}>{s}</OgChip>)}</div>
          {author && <span style={{ fontSize: 22, color: OG.muted }}>{author}</span>}
        </div>
      </OgFrame>
    ),
    size,
  );
}
