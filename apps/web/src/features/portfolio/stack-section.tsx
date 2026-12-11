"use client";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import { Tooltip } from "@/components/ui/tooltip";
import { EmptyState } from "@/components/ui/empty-state";
import { Layers } from "lucide-react";
import type { Skill, SkillCategory } from "@/lib/types";

const ORDER: SkillCategory[] = ["BACKEND", "CLOUD_DEVOPS", "SECURITY", "DATA", "FRONTEND", "AI"];

export function StackSection({ skills }: { skills: Skill[] }) {
  const t = useTranslations("stack");
  const [filter, setFilter] = useState<"ALL" | SkillCategory>("ALL");
  const present = ORDER.filter((c) => skills.some((s) => s.category === c));
  const shown = useMemo(() => (filter === "ALL" ? skills : skills.filter((s) => s.category === filter)), [filter, skills]);

  if (!skills.length) return <EmptyState icon={<Layers />} title={t("title")} />;

  return (
    <div className="space-y-8">
      <Segmented label={t("title")} value={filter} onChange={setFilter}
        options={[{ value: "ALL", label: t("all") }, ...present.map((c) => ({ value: c, label: t(c) }))]} />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((s) => (
          <li key={s.name} className="animate-fade-up">
            <Tooltip content={`${t("level", { level: s.level })} · ${t(`levels.${s.level}` as "levels.1")}`} className="w-full">
              <div tabIndex={0} className="card flex w-full items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:border-primary/40">
                <span className="truncate text-sm font-medium">{s.name}</span>
                <span className="flex gap-1" aria-label={t("level", { level: s.level })}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} className={n <= s.level ? "h-1.5 w-3 rounded-full bg-primary" : "h-1.5 w-3 rounded-full bg-line"} />
                  ))}
                </span>
              </div>
            </Tooltip>
          </li>
        ))}
      </ul>
    </div>
  );
}
