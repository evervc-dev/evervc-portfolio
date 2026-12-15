"use client";
import { Eye, Flame, Heart, Lightbulb, Link2, Ellipsis } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Menu } from "@/components/ui/menu";
import { Tooltip } from "@/components/ui/tooltip";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { env } from "@/lib/env";
import type { Reactions } from "@/lib/types";

const KINDS = [
  { kind: "LIKE", icon: Heart },
  { kind: "INSIGHTFUL", icon: Lightbulb },
  { kind: "MIND_BLOWN", icon: Flame },
] as const;

/** Registra la visita (anónima) y muestra reacciones + menú "meatballs" para compartir. */
export function Engagement({ slug, locale, title }: { slug: string; locale: string; title: string }) {
  const t = useTranslations("blog");
  const [data, setData] = useState<Reactions | null>(null);
  const base = `${env.publicApiUrl}/api/v1/public/posts/${encodeURIComponent(slug)}`;

  useEffect(() => {
    const key = `viewed:${locale}:${slug}`;
    const register = sessionStorage.getItem(key) ? Promise.resolve() : fetch(`${base}/views?locale=${locale}`, { method: "POST" }).then(() => sessionStorage.setItem(key, "1"));
    register.finally(() => fetch(`${base}/reactions?locale=${locale}`).then((r) => (r.ok ? r.json() : null)).then(setData)).catch(() => {});
  }, [base, locale, slug]);

  const react = async (kind: string) => {
    // Optimista: la UI responde al instante; si falla, revertimos y avisamos con un toast.
    const prev = data;
    if (data) {
      const mine = data.mine.includes(kind);
      setData({ ...data, mine: mine ? data.mine.filter((k) => k !== kind) : [...data.mine, kind], counts: { ...data.counts, [kind]: Math.max(0, (data.counts[kind] ?? 0) + (mine ? -1 : 1)) } });
    }
    const res = await fetch(`${base}/reactions?locale=${locale}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind }) }).catch(() => null);
    if (res?.ok) setData(await res.json());
    else { setData(prev); toast.error("Error"); }
  };

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) await navigator.share({ title, url }).catch(() => {});
    else { await navigator.clipboard.writeText(url); toast.success(t("copied")); }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
      {/* Etiqueta visible + tooltip por reacción: en móvil no hay hover, así que el texto debe estar a la vista */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span id="react-label" className="text-sm text-muted">{t("react")}</span>
        <div role="group" aria-labelledby="react-label" className="flex items-center gap-2">
          {KINDS.map(({ kind, icon: Icon }) => {
            const active = data?.mine.includes(kind);
            const label = t(`reactions.${kind}`);
            return (
              <Tooltip key={kind} content={active ? t("undoReaction", { label }) : label}>
                <button type="button" onClick={() => react(kind)} aria-pressed={!!active} aria-label={label}
                  className={cn("inline-flex h-10 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors", active ? "border-primary bg-primary/10 text-primary" : "border-line hover:border-primary/40")}>
                  <Icon className={cn("h-4 w-4", active && "fill-current")} aria-hidden="true" />
                  <span className="font-mono text-xs">{data?.counts[kind] ?? 0}</span>
                </button>
              </Tooltip>
            );
          })}
        </div>
      </div>
      <div className="flex items-center gap-3">
        {data && <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted"><Eye className="h-3.5 w-3.5" aria-hidden="true" />{t("views", { count: data.views })}</span>}
        <Menu label={t("share")} items={[
          { label: t("share"), icon: <Link2 className="h-4 w-4" aria-hidden="true" />, onSelect: share },
          { label: t("copyLink"), icon: <Link2 className="h-4 w-4" aria-hidden="true" />, onSelect: async () => { await navigator.clipboard.writeText(window.location.href); toast.success(t("copied")); } },
        ]} trigger={(p) => (
          <Tooltip content={t("shareHint")}>
            <button type="button" {...p} aria-label={t("share")} className={buttonStyles({ variant: "ghost", size: "icon", className: "h-10 w-10" })}>
              <Ellipsis className="h-5 w-5" aria-hidden="true" />
            </button>
          </Tooltip>
        )} />
      </div>
    </div>
  );
}
