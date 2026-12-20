"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, EllipsisVertical, ExternalLink, FilePlus2, Languages, Pencil, Rocket, Trash2, Undo2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Menu } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { adminFetch, json, type AdminPost, type PostStatus } from "@/features/admin/admin-api";
import { i18nEnabled } from "@/i18n/routing";
import { useAi } from "@/features/admin/use-ai";
import { PageTitle } from "@/features/admin/admin-shell";

const tone = { DRAFT: "neutral", PUBLISHED: "success", ARCHIVED: "warning" } as const;
const label = { DRAFT: "Borrador", PUBLISHED: "Publicado", ARCHIVED: "Archivado" } as const;

export default function PostsPage() {
  const qc = useQueryClient();
  const router = useRouter();
  const ai = useAi();
  const [filter, setFilter] = useState<"ALL" | PostStatus>("ALL");
  const [toDelete, setToDelete] = useState<AdminPost | null>(null);
  const posts = useQuery({ queryKey: ["posts"], queryFn: () => adminFetch<AdminPost[]>("/admin/posts") });
  const shown = useMemo(() => (posts.data ?? []).filter((p) => filter === "ALL" || p.status === filter), [posts.data, filter]);

  /** La otra versión del mismo artículo. */
  const sibling = (p: AdminPost) => posts.data?.find((o) => o.translationKey === p.translationKey && o.id !== p.id);
  const outdated = (p: AdminPost) => p.locale === "en" && (sibling(p)?.updatedAt ?? "") > p.updatedAt;

  const status = useMutation({
    mutationFn: ({ id, s }: { id: string; s: PostStatus }) => adminFetch<AdminPost>(`/admin/posts/${id}/status`, { method: "POST", body: json({ status: s }) }),
    onSuccess: (p) => { qc.invalidateQueries({ queryKey: ["posts"] }); toast.success(`"${p.title}" → ${label[p.status]}`); },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => adminFetch(`/admin/posts/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["posts"] }); toast.success("Artículo eliminado"); setToDelete(null); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <>
      <PageTitle title="Artículos" subtitle={ai === false ? "Al publicar, la web se actualiza sola." : "Al publicar, el artículo se indexa para el asistente y la web se actualiza sola."}
        action={<Link href="/admin/posts/new" className={buttonStyles({ variant: "primary" })}><FilePlus2 className="h-4 w-4" aria-hidden="true" />Nuevo artículo</Link>} />
      <Segmented label="Estado" value={filter} onChange={setFilter} className="mb-6"
        options={[{ value: "ALL", label: "Todos" }, { value: "DRAFT", label: "Borradores" }, { value: "PUBLISHED", label: "Publicados" }, { value: "ARCHIVED", label: "Archivados" }]} />

      {posts.isPending ? (
        <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : shown.length === 0 ? (
        <EmptyState icon={<FilePlus2 />} title="No hay artículos aquí" body={ai === false ? "Escribe el primero." : `Escribe el primero: el copiloto te ayuda con el SEO, las etiquetas${i18nEnabled ? " y la traducción" : " y la revisión"}.`}
          action={<Link href="/admin/posts/new" className={buttonStyles({ variant: "secondary" })}>Escribir artículo</Link>} />
      ) : (
        <ul className="card divide-y divide-line">
          {shown.map((p) => (
            <li key={p.id} className="flex items-center gap-4 px-5 py-4">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/posts/${p.id}`} className="block truncate font-medium hover:text-primary">{p.title}</Link>
                <p className="truncate font-mono text-xs text-muted">/{p.locale}/blog/{p.slug} · {p.readingTimeMin} min · {new Date(p.updatedAt).toLocaleDateString("es")}</p>
              </div>
              {outdated(p) && <Badge tone="warning" className="hidden sm:inline-flex">El español cambió</Badge>}
              {i18nEnabled && <Badge className="hidden sm:inline-flex">{p.locale.toUpperCase()}</Badge>}
              <Badge tone={tone[p.status]} dot>{label[p.status]}</Badge>
              {/* Kebab (⋮): acciones por fila, cómodo en móvil */}
              <Menu label={`Acciones de ${p.title}`} items={[
                { label: "Editar", icon: <Pencil className="h-4 w-4" />, onSelect: () => router.push(`/admin/posts/${p.id}`) },
                ...(p.status === "PUBLISHED"
                  ? [{ label: "Ver publicado", icon: <ExternalLink className="h-4 w-4" />, href: `/${p.locale}/blog/${p.slug}`, onSelect: () => {} },
                     { label: "Despublicar", icon: <Undo2 className="h-4 w-4" />, onSelect: () => status.mutate({ id: p.id, s: "DRAFT" }) }]
                  : p.status === "DRAFT"
                    ? [{ label: "Publicar", icon: <Rocket className="h-4 w-4" />, onSelect: () => status.mutate({ id: p.id, s: "PUBLISHED" }) }]
                    : [{ label: "Volver a borrador", icon: <Undo2 className="h-4 w-4" />, onSelect: () => status.mutate({ id: p.id, s: "DRAFT" }) }]),
                ...(i18nEnabled && p.locale === "es" ? [{ label: sibling(p) ? "Abrir versión en inglés" : ai === false ? "Escribir en inglés" : "Traducir al inglés", icon: <Languages className="h-4 w-4" />, onSelect: () => router.push(`/admin/posts/${sibling(p)?.id ?? `new?from=${p.id}`}`) }] : []),
                ...(p.status !== "ARCHIVED" ? [{ label: "Archivar", icon: <Archive className="h-4 w-4" />, onSelect: () => status.mutate({ id: p.id, s: "ARCHIVED" }) }] : []),
                { label: "Eliminar", icon: <Trash2 className="h-4 w-4" />, danger: true, onSelect: () => setToDelete(p) },
              ]} trigger={(t) => (
                <button type="button" {...t} aria-label="Acciones" className={buttonStyles({ variant: "ghost", size: "icon", className: "h-9 w-9" })}><EllipsisVertical className="h-4 w-4" aria-hidden="true" /></button>
              )} />
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!toDelete} onClose={() => setToDelete(null)} title="¿Eliminar artículo?"
        footer={<><Button variant="ghost" onClick={() => setToDelete(null)}>Cancelar</Button><Button variant="danger" disabled={remove.isPending} onClick={() => toDelete && remove.mutate(toDelete.id)}>Eliminar definitivamente</Button></>}>
        <p className="text-sm text-muted">Se eliminará <strong className="text-fg">{toDelete?.title}</strong>, sus reacciones y sus vistas. Sus fragmentos se quitarán del índice de la IA. No se puede deshacer; si solo quieres ocultarlo, archívalo.</p>
      </Modal>
    </>
  );
}
