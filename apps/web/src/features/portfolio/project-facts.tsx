import { getTranslations } from "next-intl/server";
import { formatMonthYear } from "@/lib/format";
import type { ProjectDetail } from "@/lib/types";

type Facts = Pick<ProjectDetail, "myRole" | "teamSize" | "startedOn" | "endedOn" | "stage">;

/** Tu participación en el proyecto (rol, equipo, periodo, estado): solo los datos rellenados en el panel. */
export async function ProjectFacts({ project: p, locale }: { project: Facts; locale: string }) {
  const t = await getTranslations("projects");
  const facts = [
    p.myRole && { label: t("myRole"), value: p.myRole },
    p.teamSize && { label: t("team"), value: p.teamSize === 1 ? t("teamSolo") : t("teamOf", { n: p.teamSize }) },
    p.startedOn && { label: t("period"), value: `${formatMonthYear(p.startedOn, locale)} — ${p.endedOn ? formatMonthYear(p.endedOn, locale) : t("ongoing")}` },
    p.stage && { label: t("stage"), value: t(`stages.${p.stage}`) },
  ].filter(Boolean) as { label: string; value: string }[];
  if (!facts.length) return null;
  return (
    <dl className="space-y-3 border-b border-line pb-4">
      {facts.map((f) => (
        <div key={f.label}>
          <dt className="font-mono text-xs uppercase tracking-widest text-muted">{f.label}</dt>
          <dd className="m-0 mt-0.5 text-sm">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
