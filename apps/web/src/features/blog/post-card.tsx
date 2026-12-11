import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import type { PostCard as Post } from "@/lib/types";

export async function PostCard({ post }: { post: Post }) {
  const t = await getTranslations("blog");
  const locale = await getLocale();
  return (
    <article className="group card relative flex h-full flex-col overflow-hidden transition-[border,transform] duration-300 hover:-translate-y-1 hover:border-primary/40">
      {post.coverImageUrl && (
        <div className="relative aspect-[16/9] overflow-hidden bg-surface-2">
          <Image src={post.coverImageUrl} alt="" fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-3 p-6">
        <p className="font-mono text-xs text-muted">
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, locale)}</time> · {t("readingTime", { minutes: post.readingTimeMin })}
        </p>
        <h3 className="text-xl font-semibold leading-snug">
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">{post.title}</Link>
        </h3>
        <p className="line-clamp-3 text-[15px] leading-relaxed text-muted">{post.excerpt}</p>
        {post.tags.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
            {post.tags.slice(0, 3).map((tag) => <Badge key={tag.slug}>{tag.name}</Badge>)}
          </div>
        )}
      </div>
    </article>
  );
}
