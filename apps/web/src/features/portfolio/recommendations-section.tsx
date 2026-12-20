import { ArrowUpRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { SmartImage } from "@/components/ui/smart-image";
import { safeUrl } from "@/components/brand/social-links";
import { cn } from "@/lib/cn";
import type { Recommendation } from "@/lib/types";
import { authorLine, initials } from "./recommendations";

/** Citas de docentes, jefes, compañeros o clientes. La cita es el foco: sin estrellas ni adornos. */
export async function RecommendationsSection({ items }: { items: Recommendation[] }) {
  const t = await getTranslations("recommendations");
  const cols = items.length === 1 ? "lg:col-span-8" : items.length === 2 ? "md:col-span-4 lg:col-span-6" : "md:col-span-4 lg:col-span-4";
  return (
    <>
      {items.map((r, i) => {
        const avatar = safeUrl(r.avatarUrl);
        const source = safeUrl(r.sourceUrl);
        const rel = t(`relationships.${r.relationship}`);
        return (
          <figure key={`${r.authorName}-${i}`} className={cn("reveal card col-span-4 flex flex-col justify-between gap-6 p-6", cols)}>
            <blockquote className="text-base leading-relaxed text-fg md:text-lg">
              <p className="whitespace-pre-line">“{r.quote.trim()}”</p>
              {r.translated && <footer className="mt-3 text-sm text-muted">{t("translated")}</footer>}
            </blockquote>
            <figcaption className="flex items-center gap-3">
              {avatar ? (
                <SmartImage src={avatar} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-full border border-line object-cover" />
              ) : (
                <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-surface-2 font-mono text-sm font-semibold text-muted">
                  {initials(r.authorName)}
                </span>
              )}
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block font-medium">{r.authorName}</span>
                <span className="block text-sm text-muted">{authorLine(r, rel)}</span>
              </span>
              {source && (
                <a href={source} target="_blank" rel="noreferrer" aria-label={`${t("source")}: ${r.authorName}`}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-fg">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </figcaption>
          </figure>
        );
      })}
    </>
  );
}
