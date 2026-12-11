"use client";
import { ListFilter } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Menu } from "@/components/ui/menu";
import { Segmented } from "@/components/ui/segmented";
import { buttonStyles } from "@/components/ui/button";

/** Escritorio: control segmentado. Móvil: botón "doner" (≡ decreciente) que abre el menú de etiquetas. */
export function TagFilter({ tags, current }: { tags: { slug: string; name: string; posts: number }[]; current?: string }) {
  const t = useTranslations("blog");
  const router = useRouter();
  const go = (slug: string) => router.push(slug === "ALL" ? "/blog" : `/blog?tag=${slug}`);
  if (!tags.length) return null;
  return (
    <>
      <div className="hidden md:block">
        <Segmented label={t("filter")} value={current ?? "ALL"} onChange={go}
          options={[{ value: "ALL", label: t("allTags") }, ...tags.slice(0, 8).map((x) => ({ value: x.slug, label: x.name }))]} />
      </div>
      <div className="md:hidden">
        <Menu label={t("filter")} align="start" items={[{ label: t("allTags"), onSelect: () => go("ALL") }, ...tags.map((x) => ({ label: `${x.name} (${x.posts})`, onSelect: () => go(x.slug) }))]}
          trigger={(p) => (
            <button type="button" {...p} className={buttonStyles({ variant: "secondary", size: "sm" })}>
              <ListFilter className="h-4 w-4" aria-hidden="true" />{current ? tags.find((x) => x.slug === current)?.name : t("filter")}
            </button>
          )} />
      </div>
    </>
  );
}
