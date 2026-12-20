"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Languages, Lock, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LEAVE_UNSAVED, useConfirm } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { adminFetch, json } from "@/features/admin/admin-api";
import { PageTitle } from "@/features/admin/admin-shell";
import { apiFieldErrors, FormField } from "@/features/admin/form-field";
import { i18nEnabled } from "@/i18n/routing";

type Item = { id: string; group: string; label: string; source: string; text: string | null; edited: boolean; authored: boolean };
type Overview = { auto: boolean; running: boolean; error: string | null; items: Item[] };

const KEY = ["admin", "translations"];

/** Inglés del sitio. Con IA se traduce solo y aquí se corrige; sin ella (AI_ENABLED=false), se escribe aquí. */
export default function TranslationsPage() {
  const qc = useQueryClient();
  const [openId, setOpenId] = useState<string | null>(null);
  const q = useQuery({ queryKey: KEY, queryFn: () => adminFetch<Overview>("/admin/translations"), refetchInterval: (s) => (s.state.data?.running ? 2000 : false) });
  const run = useMutation({
    mutationFn: () => adminFetch("/admin/translations/run", { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
    onError: (e) => toast.error(e.message),
  });

  const items = useMemo(() => q.data?.items ?? [], [q.data]);
  const groups = useMemo(() => {
    const out = new Map<string, Item[]>();
    for (const i of items) out.set(i.group, [...(out.get(i.group) ?? []), i]);
    return [...out];
  }, [items]);
  const pending = items.filter((i) => i.text === null).length;
  const auto = q.data?.auto !== false;
  const running = !!q.data?.running || run.isPending;
  const current = items.find((i) => i.id === openId);

  return (
    <>
      <PageTitle title="Inglés" subtitle={auto ? "Escribes en español y la IA lo traduce al guardar. Aquí lo revisas y lo corriges." : "Cada texto que publicas en español espera aquí su versión en inglés. Ábrelo y escríbela."}
        action={auto && pending > 0 && (
          <Button variant="primary" disabled={running} onClick={() => run.mutate()}>
            <Languages className="h-4 w-4" aria-hidden="true" />{running ? "Traduciendo…" : pending === 1 ? "Traducir 1 pendiente" : `Traducir ${pending} pendientes`}
          </Button>
        )} />

      {!i18nEnabled && <p className="mb-6 max-w-2xl text-sm text-muted">El sitio todavía se publica solo en español: puedes dejar el inglés revisado antes de activarlo.</p>}
      {auto && q.data?.error && !running && <p role="alert" className="mb-6 text-sm text-danger">{q.data.error}. Lo pendiente se sigue viendo en español; puedes volver a intentarlo.</p>}

      {q.isPending ? (
        <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
      ) : q.isError ? (
        <p role="alert" className="text-danger">{q.error.message}</p>
      ) : groups.length === 0 ? (
        <EmptyState icon={<Languages />} title="No hay textos publicados" body="Cuando publiques contenido en el portafolio, su traducción aparecerá aquí." />
      ) : (
        <div className="card divide-y divide-line" aria-busy={running}>
          {groups.map(([group, list]) => <Group key={group} title={group} items={list} onOpen={setOpenId} />)}
        </div>
      )}

      {current && <Editor key={current.id} item={current} auto={auto} onClose={() => setOpenId(null)} />}
    </>
  );
}

function Group({ title, items, onOpen }: { title: string; items: Item[]; onOpen: (id: string) => void }) {
  const pending = items.filter((i) => i.text === null).length;
  return (
    <details className="group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
        <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-90" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
        {pending > 0 ? <Badge tone="warning">{pending} por traducir</Badge> : <span className="font-mono text-xs text-muted">{items.length}</span>}
      </summary>
      <ul className="border-t border-line">
        {items.map((i) => (
          <li key={i.id}>
            <button type="button" onClick={() => onOpen(i.id)} className="flex w-full items-start gap-4 px-5 py-3 text-left hover:bg-surface-2">
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-muted">{i.label}</span>
                <span className={i.text === null ? "line-clamp-2 text-sm text-muted" : "line-clamp-2 text-sm"} lang={i.text === null ? "es" : "en"}>{i.text ?? i.source}</span>
              </span>
              {i.text === null ? <Badge tone="warning">Pendiente</Badge> : i.edited && <Badge>Corregido</Badge>}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Editor({ item, auto, onClose }: { item: Item; auto: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [ask, confirmDialog] = useConfirm();
  const [text, setText] = useState(item.text ?? "");
  const [error, setError] = useState<string>();
  const locked = auto && item.authored;
  const dirty = text !== (item.text ?? "");
  const done = (msg: string) => { qc.invalidateQueries({ queryKey: KEY }); toast.success(msg); onClose(); };

  const save = useMutation({
    mutationFn: () => adminFetch(`/admin/translations/${item.id}`, { method: "PUT", body: json({ text }) }),
    onSuccess: () => done("Traducción guardada"),
    onError: (e) => setError(apiFieldErrors(e).text ?? e.message),
  });
  const redo = useMutation({
    mutationFn: () => adminFetch(`/admin/translations/${item.id}/redo`, { method: "POST" }),
    onSuccess: () => done("Traduciendo de nuevo…"),
    onError: (e) => toast.error(e.message),
  });
  const close = async () => { if (!dirty || await ask(LEAVE_UNSAVED)) onClose(); };
  const again = async () => {
    if ((item.edited || dirty) && !(await ask({ title: "¿Volver a traducir?", body: "Se perderá tu corrección y la IA escribirá otra versión.", confirmLabel: "Volver a traducir", danger: true }))) return;
    redo.mutate();
  };
  const rows = Math.min(16, Math.max(3, Math.ceil(item.source.length / 70) + item.source.split("\n").length - 1));
  const busy = save.isPending || redo.isPending;

  return (
    <>
      <Modal open onClose={close} title={item.label} className="w-[min(94vw,720px)]"
        footer={<>
          {auto && <Button variant="ghost" className="mr-auto" disabled={busy} onClick={again}><RotateCcw className="h-4 w-4" aria-hidden="true" />{item.text === null ? "Traducir" : "Volver a traducir"}</Button>}
          {!locked && <Button variant="primary" disabled={busy || !dirty || !text.trim()} onClick={() => save.mutate()}>Guardar</Button>}
        </>}>
        <div className="space-y-6">
          <div className="space-y-1.5">
            <p className="text-sm font-medium">Español</p>
            <p lang="es" className="max-h-60 overflow-y-auto whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">{item.source}</p>
          </div>
          {locked ? (
            <div className="space-y-1.5">
              <p className="text-sm font-medium">Inglés</p>
              <p lang="en" className="whitespace-pre-wrap break-words text-sm leading-relaxed">{item.text ?? "Pendiente"}</p>
              <p className="flex items-center gap-1.5 pt-2 text-xs text-muted"><Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />Son palabras de otra persona: puedes volver a traducirlas, pero no reescribirlas.</p>
            </div>
          ) : (
            <FormField label="Inglés" error={error} hint={!auto && item.authored ? "Son palabras de otra persona: tradúcelas tal cual, sin añadir ni suavizar nada." : auto ? "Si después cambias el texto en español, se traduce de nuevo y esta corrección deja de usarse." : "Si después cambias el texto en español, tendrás que volver a escribirlo. Mientras tanto se muestra el español."}>
              {(a) => <textarea {...a} lang="en" rows={rows} maxLength={40000} className="input text-sm leading-relaxed" value={text} onChange={(e) => { setText(e.target.value); setError(undefined); }} />}
            </FormField>
          )}
        </div>
      </Modal>
      {confirmDialog}
    </>
  );
}
