export function formatDate(iso: string | null | undefined, locale: string, opts: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) {
  if (!iso) return "";
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-ES", opts).format(new Date(iso));
}

/**
 * Fecha de calendario ("2025-02-07") como "feb 2025". Se formatea en UTC: con la zona local (UTC−6)
 * el 1 de un mes caía en el mes anterior. Un 1 de enero significa "solo conozco el año" y se muestra "2021".
 */
export function formatMonthYear(iso: string | null | undefined, locale: string) {
  if (!iso) return "";
  const yearOnly = /^\d{4}-01-01/.test(iso);
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-ES", yearOnly ? { year: "numeric", timeZone: "UTC" } : { month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(iso.slice(0, 10)));
}

export function relativeTime(iso: string | null | undefined, locale: string) {
  if (!iso) return "";
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}

/** Extrae los encabezados h2/h3 del Markdown para la tabla de contenidos (mismo slug que rehype-slug). */
export function extractToc(md: string): { depth: 2 | 3; text: string; id: string }[] {
  const out: { depth: 2 | 3; text: string; id: string }[] = [];
  const seen = new Map<string, number>();
  let inCode = false;
  for (const line of md.split("\n")) {
    if (line.trim().startsWith("```")) inCode = !inCode;
    if (inCode) continue;
    const m = /^(#{2,3})\s+(.+?)\s*#*$/.exec(line);
    if (!m) continue;
    const text = m[2]!.replace(/[`*_]/g, "");
    let id = text.toLowerCase().trim().replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s/g, "-");
    const n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    if (n > 0) id = `${id}-${n}`;
    out.push({ depth: m[1]!.length as 2 | 3, text, id });
  }
  return out;
}
