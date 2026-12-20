"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EllipsisVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Menu } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { LEAVE_UNSAVED, useConfirm } from "@/components/ui/confirm-dialog";
import { adminFetch, json } from "./admin-api";
import { FieldView, withNumbers } from "./field-controls";
import { apiFieldErrors, focusFirstError, RequiredNote, type FieldErrors } from "./form-field";
import { FormPage } from "./form-page";
import type { Field, FormSection, Row } from "./fields";
import { validate } from "./validation";

export type { Field, FormSection } from "./fields";
export { validate } from "./validation";
export { ListInput, parseList } from "./field-controls";

/**
 * Cambia ?edit= sin pedir nada al servidor (Next sincroniza useSearchParams con el historial). Con router.push/replace, si
 * el sitio se había desplegado con el formulario abierto, Next recargaba la página entera, el aviso de cambios sin guardar
 * lo impedía y el formulario no se podía cerrar.
 */
function showUrl(how: "push" | "replace", url: string) {
  if (how === "push") window.history.pushState(null, "", url); else window.history.replaceState(null, "", url);
}

/**
 * CRUD declarativo: cada recurso del portafolio se describe con una lista de campos y este componente pinta la lista,
 * el formulario y las mutaciones.
 * - Formularios cortos (sin sections): modal.
 * - Formularios largos (con sections): pantalla completa ligada a la URL (?edit=<path>:<id|new>), así «Atrás» del
 *   navegador o del móvil la cierra y se puede recargar sin perder dónde estabas.
 */
export function ResourceManager({ path, fields, title, describe, icon, defaults, single, sections, singular, base = "/admin/portfolio" }: {
  path: string; fields: Field[]; title: string; describe: (r: Row) => { primary: string; secondary?: string; badge?: string };
  icon: React.ReactNode; defaults: Row; single?: boolean; sections?: FormSection[];
  /** Nombre en singular para el título del formulario («Nuevo proyecto»). Por defecto, title. */
  singular?: string;
  /** Prefijo de la API. Por defecto el del portafolio; los ajustes del sitio viven en /admin/site. */
  base?: string;
}) {
  const qc = useQueryClient();
  const [ask, confirmDialog] = useConfirm();
  const pathname = usePathname();
  const params = useSearchParams();
  const full = !!sections?.length;
  const [editing, setEditing] = useState<Row | null>(null);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const q = useQuery({ queryKey: ["admin", path], queryFn: () => adminFetch<Row[] | Row>(`${base}/${path}`) });
  const rows: Row[] = Array.isArray(q.data) ? q.data : q.data ? [q.data] : [];

  // ----- Pantalla completa ligada a la URL -----
  const editParam = params.get("edit");
  const target = editParam?.startsWith(`${path}:`) ? editParam.slice(path.length + 1) : null;
  const pushed = useRef(false);
  // Borrador: el ref lo leen los efectos (Atrás con cambios); el estado, el render (reabrir con lo escrito)
  type Draft = { target: string; row: Row; dirty: boolean };
  const draft = useRef<Draft | null>(null);
  const [draftView, setDraftView] = useState<Draft | null>(null);
  const closing = useRef(false);
  /** Destino ya cerrado: el formulario se quita al momento, sin esperar a que cambie la URL. */
  const [closed, setClosed] = useState<string | null>(null);

  const urlWith = useCallback((edit: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (edit) next.set("edit", edit); else next.delete("edit");
    const qs = next.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [params, pathname]);

  const openFull = (r: Row) => {
    const t = single ? "editar" : r.id ?? "new";
    draft.current = { target: t, row: r, dirty: false };
    setDraftView(draft.current);
    pushed.current = true;
    setClosed(null);
    showUrl("push", urlWith(`${path}:${t}`));
  };

  const closeFull = useCallback(async (dirty: boolean) => {
    if (dirty && !(await ask(LEAVE_UNSAVED))) return;
    closing.current = true;
    draft.current = null;
    setDraftView(null);
    setServerErrors({});
    setClosed(target);
    if (pushed.current) { pushed.current = false; window.history.back(); } else showUrl("replace", urlWith(null));
  }, [ask, target, urlWith]);

  // «Atrás» con cambios sin guardar: se reabre al instante con lo escrito y se pregunta; si se confirma, se sale
  const lastTarget = useRef(target);
  useEffect(() => {
    const prev = lastTarget.current;
    lastTarget.current = target;
    if (prev && !target && !closing.current && draft.current?.dirty) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- al reabrir se pinta con lo que se había escrito
      setDraftView(draft.current);
      pushed.current = true;
      showUrl("push", urlWith(`${path}:${prev}`));
      void ask(LEAVE_UNSAVED).then((leave) => { if (leave) void closeFull(false); });
      return;
    }
    if (!target) { closing.current = false; setClosed(null); }
  }, [target, path, urlWith, ask, closeFull]);

  const onDraft = useCallback((row: Row, dirty: boolean) => {
    if (!target) return;
    draft.current = { target, row, dirty };
  }, [target]);

  // Lo guardado (para saber si hay cambios) y con qué se abre (lo guardado o, tras «Atrás» cancelado, lo escrito)
  const saved: Row | null = !target ? null
    : target === "new" ? { ...defaults }
    : single ? rows[0] ?? null
    : rows.find((r) => r.id === target) ?? null;
  const fullInitial: Row | null = draftView?.target === target ? draftView.row : saved;

  const open = (r: Row) => (full ? openFull(r) : setEditing(r));

  const save = useMutation({
    mutationFn: (r: Row) => single
      ? adminFetch(`${base}/${path}`, { method: "PUT", body: json(r) })
      : r.id ? adminFetch(`${base}/${path}/${r.id}`, { method: "PUT", body: json(r) }) : adminFetch(`${base}/${path}`, { method: "POST", body: json(r) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", path] });
      toast.success("Guardado · la web se revalida sola");
      if (full) closeFull(false); else setEditing(null);
    },
    onError: (e) => { setServerErrors(apiFieldErrors(e)); toast.error(e.message); },
  });
  const remove = useMutation({
    mutationFn: (id: string) => adminFetch(`${base}/${path}/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", path] }); toast.success("Eliminado"); },
    onError: (e) => toast.error(e.message),
  });

  const name = singular ?? title;
  const heading = (r: Row) => (single ? `Editar ${name.toLowerCase()}` : r.id ? `Editar · ${describe(r).primary || name}` : `Nuevo · ${name}`);

  return (
    <div className="space-y-4">
      {!single && <div className="flex justify-end"><Button variant="secondary" onClick={() => open({ ...defaults })}><Plus className="h-4 w-4" aria-hidden="true" />Añadir</Button></div>}
      {q.isPending ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
        : rows.length === 0 ? <EmptyState icon={icon} title={`Sin ${title.toLowerCase()}`} action={<Button variant="secondary" onClick={() => open({ ...defaults })}>Añadir el primero</Button>} />
        : (
          <ul className="card divide-y divide-line">
            {rows.map((r, i) => {
              const d = describe(r);
              return (
                <li key={r.id ?? i} className="flex items-center gap-4 px-5 py-4">
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{d.primary}</p>{d.secondary && <p className="truncate text-sm text-muted">{d.secondary}</p>}</div>
                  {d.badge && <Badge>{d.badge}</Badge>}
                  {single ? <Button variant="ghost" size="sm" onClick={() => open(r)}><Pencil className="h-4 w-4" aria-hidden="true" />Editar</Button> : (
                    <Menu label="Acciones" items={[
                      { label: "Editar", icon: <Pencil className="h-4 w-4" />, onSelect: () => open(r) },
                      { label: "Eliminar", icon: <Trash2 className="h-4 w-4" />, danger: true, onSelect: async () => {
                        if (r.id && await ask({ title: `¿Eliminar «${d.primary}»?`, body: "Esta acción no se puede deshacer.", confirmLabel: "Eliminar", danger: true })) remove.mutate(r.id);
                      } },
                    ]} trigger={(p) => <button type="button" {...p} aria-label="Acciones" className={buttonStyles({ variant: "ghost", size: "icon", className: "h-9 w-9" })}><EllipsisVertical className="h-4 w-4" aria-hidden="true" /></button>} />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      {confirmDialog}
      {!full && editing && <FormModal fields={fields} initial={editing} title={heading(editing)} busy={save.isPending} serverErrors={serverErrors} ask={ask}
        onClose={() => { setEditing(null); setServerErrors({}); }} onSave={(r) => { setServerErrors({}); save.mutate(r); }} />}
      {full && target && target !== closed && (fullInitial
        ? <FormPage key={target} fields={fields} sections={sections!} initial={fullInitial} baseline={saved ?? fullInitial} heading={heading(fullInitial)} backLabel={title}
            isNew={!single && target === "new"} busy={save.isPending} serverErrors={serverErrors} onChange={onDraft}
            onClose={closeFull} onSave={(r) => { setServerErrors({}); save.mutate(r); }} />
        : q.isPending ? null : <MissingRow onBack={() => closeFull(false)} />)}
    </div>
  );
}

/** El enlace apunta a un elemento que ya no existe (p. ej. se borró en otra pestaña). */
function MissingRow({ onBack }: { onBack: () => void }) {
  useEffect(() => { toast.error("No se encontró ese elemento: puede que se haya eliminado"); onBack(); }, [onBack]);
  return null;
}

/** Formulario corto en modal. Mismo diseño de campos que la pantalla completa (half comparte fila). */
function FormModal({ fields, initial, title, busy, serverErrors, ask, onClose, onSave }: {
  fields: Field[]; initial: Row; title: string; busy: boolean; serverErrors: FieldErrors;
  ask: ReturnType<typeof useConfirm>[0]; onClose: () => void; onSave: (r: Row) => void;
}) {
  const [row, setRow] = useState<Row>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const dirty = JSON.stringify(row) !== JSON.stringify(initial);
  const close = async () => { if (!dirty || await ask(LEAVE_UNSAVED)) onClose(); };

  // Errores que devuelve la API (p. ej. slug duplicado): se marcan en su campo igual que los del navegador
  useEffect(() => {
    if (!Object.keys(serverErrors).length) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza la respuesta de la API con el formulario
    setErrors(serverErrors);
    focusFirstError(formRef.current);
  }, [serverErrors]);

  const set = (k: string, v: unknown) => {
    setRow((r) => ({ ...r, [k]: v }));
    // Al corregir un campo se quita su error (los demás se mantienen hasta el siguiente intento)
    setErrors((e) => { if (!(k in e)) return e; const next = { ...e }; delete next[k]; return next; });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(fields, row);
    setErrors(found);
    const n = Object.keys(found).length;
    if (n) {
      toast.error(n === 1 ? "Revisa el campo marcado" : `Revisa los ${n} campos marcados`);
      focusFirstError(formRef.current);
      return;
    }
    onSave(withNumbers(row, fields));
  };

  return (
    <Modal open onClose={close} title={title} className="w-[min(94vw,720px)]"
      footer={<><Button variant="ghost" onClick={close}>Cancelar</Button><Button type="submit" form={formId} variant="primary" disabled={busy}>{busy ? "Guardando…" : "Guardar"}</Button></>}>
      <form id={formId} ref={formRef} noValidate onSubmit={submit} className="space-y-5">
        {fields.some((f) => f.required) && <RequiredNote />}
        <div className="grid gap-5 md:grid-cols-2">
          {fields.map((f) => (
            <div key={f.key} className={f.half ? "min-w-0" : "min-w-0 md:col-span-2"}>
              <FieldView field={f} value={row[f.key]} error={errors[f.key]} set={(v) => set(f.key, v)} row={row} />
            </div>
          ))}
        </div>
      </form>
    </Modal>
  );
}
