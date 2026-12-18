import { GraduationCap } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { formatMonthYear } from "@/lib/format";
import type { Education } from "@/lib/types";

/** Formación académica (bajo la experiencia, en Trayectoria). Sin fecha de fin = «En curso». */
export async function EducationList({ items, locale }: { items: Education[]; locale: string }) {
  const t = await getTranslations("experience");
  return (
    <div id="education" aria-labelledby="education-title">
      <h3 id="education-title" className="eyebrow mb-5">{t("education")}</h3>
      <ul className="space-y-6">
        {items.map((e, i) => (
          <li key={`${e.institution}-${i}`} className="flex items-start gap-3">
            <GraduationCap className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-medium">{e.degree}</p>
              <p className="text-sm text-muted">{e.institution} · {formatMonthYear(e.startDate, locale)} — {e.endDate ? formatMonthYear(e.endDate, locale) : t("inProgress")}</p>
              {e.description && <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-muted">{e.description}</p>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
