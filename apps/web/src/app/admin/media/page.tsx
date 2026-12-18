"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, FileText, Images, RefreshCw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { adminFetch, json } from "@/features/admin/admin-api";
import { PageTitle } from "@/features/admin/admin-shell";
import {
  applyFilter, deletable, formatBytes, isImage, resultMessage, summarize,
  type DeleteResult, type MediaFile, type MediaFilter,
} from "@/features/admin/media-library";

export default function MediaPage() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<MediaFilter>("UNUSED");
  const [toDelete, setToDelete] = useState<MediaFile[] | null>(null);
  const files = useQuery({ queryKey: ["media"], queryFn: () => adminFetch<MediaFile[]>("/admin/media"), staleTime: 0 });
  const all = useMemo(() => files.data ?? [], [files.data]);
  const s = useMemo(() => summarize(all), [all]);
  const shown = useMemo(() => applyFilter(all, filter), [all, filter]);

  const remove = useMutation({
    mutationFn: (keys: string[]) => adminFetch<DeleteResult>("/admin/media/delete", { method: "POST", body: json({ keys }) }),
    onSuccess: (r) => {
      const m = resultMessage(r);
      if (m.ok) toast.success(m.ok);
      if (m.warn) toast.warning(m.warn, { duration: 10_000 });
      setToDelete(null);
      qc.invalidateQueries({ queryKey: ["media"] });
    },
    onError: (e) => toast.error(e.message),
  });
  const pendingBytes = (toDelete ?? []).reduce((a, f) => a + f.size, 0);

  return (
    <>
      <PageTitle title="Archivos"
        subtitle="Todo lo que has subido. Solo se pueden borrar los que no se usan en ningún sitio y tienen más de 24 h."
        action={
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => files.refetch()} disabled={files.isFetching} aria-label="Volver a comprobar">
              <RefreshCw className={files.isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} aria-hidden="true" />Comprobar
            </Button>
            <Button variant="danger" disabled={!s.removable.length} onClick={() => setToDelete(s.removable)}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />Borrar los no usados{s.removable.length ? ` (${s.removable.length})` : ""}
            </Button>
          </div>
        } />

      {files.isPending ? (
        <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : files.isError ? (
        <EmptyState icon={<Images />} title="No se pudo leer el almacenamiento" body={files.error.message}
          action={<Button variant="secondary" onClick={() => files.refetch()}>Reintentar</Button>} />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted">
            {s.count} {s.count === 1 ? "archivo" : "archivos"} · {formatBytes(s.bytes)} en total
            {" · "}<span className="text-fg">{s.removable.length} {s.removable.length === 1 ? "se puede borrar" : "se pueden borrar"} ({formatBytes(s.removableBytes)})</span>
          </p>
          <Segmented label="Mostrar" value={filter} onChange={setFilter} className="mb-6"
            options={[{ value: "UNUSED", label: `Sin usar (${s.unused})` }, { value: "USED", label: `En uso (${s.count - s.unused})` }, { value: "ALL", label: `Todos (${s.count})` }]} />
          {shown.length === 0 ? (
            <EmptyState icon={<Images />} title={filter === "UNUSED" ? "No hay archivos sin usar" : "No hay archivos aquí"}
              body={filter === "UNUSED" ? "Todo lo que has subido se está usando." : undefined} />
          ) : (
            <ul className="card divide-y divide-line">
              {shown.map((f) => (
                <li key={f.key} className="flex items-center gap-4 px-5 py-4">
                  <a href={f.url} target="_blank" rel="noreferrer" aria-label={`Abrir ${f.name}`}
                     className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-sm)] bg-surface-2 text-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element -- miniatura de un archivo propio de MinIO */}
                    {isImage(f.name) ? <img src={f.url} alt="" loading="lazy" className="h-full w-full object-cover" /> : <FileText className="h-5 w-5" aria-hidden="true" />}
                  </a>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium" title={f.key}>{f.name}</p>
                    <p className="truncate font-mono text-xs text-muted">{f.folder || "—"} · {formatBytes(f.size)} · {new Date(f.lastModified).toLocaleDateString("es")}</p>
                    {f.used && <p className="mt-1 truncate text-xs text-muted" title={f.usedBy.join("\n")}>Se usa en: {f.usedBy.join(", ")}</p>}
                  </div>
                  {f.used ? <Badge tone="success" dot>En uso</Badge>
                    : f.recent ? <Badge tone="neutral" className="hidden sm:inline-flex">Reciente</Badge>
                    : <Badge tone="warning" dot className="hidden sm:inline-flex">Sin usar</Badge>}
                  <a href={f.url} target="_blank" rel="noreferrer" aria-label={`Abrir ${f.name}`} title="Abrir"
                     className="hidden h-9 w-9 place-items-center rounded-[var(--radius-sm)] text-muted hover:bg-surface-2 hover:text-fg sm:grid">
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <Button variant="ghost" size="icon" className="h-9 w-9 text-muted hover:text-danger" disabled={!deletable(f)}
                    aria-label={`Borrar ${f.name}`}
                    title={f.used ? "Se está usando" : f.recent ? "Subido hace menos de 24 h" : "Borrar"}
                    onClick={() => setToDelete([f])}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <Modal open={!!toDelete} onClose={() => setToDelete(null)}
        title={toDelete?.length === 1 ? "¿Borrar este archivo?" : `¿Borrar ${toDelete?.length ?? 0} archivos sin usar?`}
        footer={<>
          <Button variant="ghost" onClick={() => setToDelete(null)}>Cancelar</Button>
          <Button variant="danger" disabled={remove.isPending} onClick={() => toDelete && remove.mutate(toDelete.map((f) => f.key))}>
            {remove.isPending ? "Borrando…" : "Borrar definitivamente"}
          </Button>
        </>}>
        <div className="space-y-3 text-sm text-muted">
          <p>
            {toDelete?.length === 1
              ? <><strong className="text-fg">{toDelete[0]?.name}</strong> ({formatBytes(pendingBytes)}) se borrará de MinIO.</>
              : <>Se borrarán de MinIO y se liberarán <strong className="text-fg">{formatBytes(pendingBytes)}</strong>.</>}
            {" "}No hay papelera: no se puede deshacer.
          </p>
          <p>Antes de borrar, la API vuelve a comprobar que ningún perfil, proyecto, artículo u otro contenido lo use; si algo cambió, ese archivo se salta.</p>
        </div>
      </Modal>
    </>
  );
}
