import { getLocale, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Tooltip } from "@/components/ui/tooltip";
import { relativeTime } from "@/lib/format";
import type { Health } from "@/lib/types";

const tone = { UP: "success", DEGRADED: "warning", DOWN: "danger", UNKNOWN: "neutral" } as const;

/** Estado en vivo (lo calcula la API cada 5 min). Tooltip con latencia y antigüedad del chequeo. */
export async function StatusBadge({ health }: { health: Health }) {
  // En el sitio público solo se muestra "En línea": un "Caído" no ayuda al visitante y resta confianza.
  // El estado real sigue disponible en la API y en el panel.
  if (health.state !== "UP") return null;
  const t = await getTranslations("projects");
  const locale = await getLocale();
  const label = t(`status.${health.state}`);
  const badge = <Badge tone={tone[health.state]} dot pulse={health.state === "UP"}>{label}</Badge>;
  if (!health.checkedAt) return badge;
  return (
    <Tooltip content={t("statusDetail", { latency: health.latencyMs, when: relativeTime(health.checkedAt, locale) })}>
      <span tabIndex={0} className="rounded-full">{badge}</span>
    </Tooltip>
  );
}
