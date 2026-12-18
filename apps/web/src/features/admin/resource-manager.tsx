"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, EllipsisVertical, FileText, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Menu } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { Toggle } from "@/components/ui/toggle";
import { SOCIAL_NETWORKS } from "@/components/brand/social-links";
import { i18nEnabled } from "@/i18n/routing";
import { adminFetch, json } from "./admin-api";
import { apiFieldErrors, focusFirstError, FormField, isEmail, isHttpUrl, RequiredNote, type ControlProps, type FieldErrors } from "./form-field";

/**
 * CRUD declarativo: cada recurso del portafolio se describe con una lista de campos
 * y este componente pinta la lista, el formulario (modal) y las mutaciones.
 */
type Base = { key: string; label: string; hint?: React.ReactNode; required?: boolean; placeholder?: string };
export type Field =
  | Base & { type: "text" | "url" | "textarea"; maxLength?: number; format?: "email" }
  /** after: clave de otra fecha que esta no puede preceder (p. ej. fin ≥ inicio). */
  | Base & { type: "date"; after?: string }
  /** Entero entre min (por defecto 0) y max; vacío se guarda como min, o como null si es optional. */
  | Base & { type: "number"; min?: number; max?: number; optional?: boolean }
  | Base & { type: "localized"; multiline?: boolean; rows?: number; maxLength?: number }
  | Base & { type: "list" }
  | Base & { type: "toggle" }
  | Base & { type: "select"; options: (string | { value: string; label: string })[] }
  /** Sube a MinIO y guarda la URL. Con localized, guarda {es, en} (un archivo por idioma). */
  | Base & { type: "upload"; accept: "image" | "pdf"; folder: string; localized?: boolean }
  /** Mapa red → URL (LinkedIn, GitHub…). */
  | Base & { type: "socials" }
  /** Lista ordenada de enlaces con nombre: [{label, url}] (p. ej. repositorios). */
  | Base & { type: "links"; max: number; labelPlaceholder?: string; addLabel: string }
  /** Lista ordenada de imágenes con pie: [{url, caption}]; cada una se sube a MinIO o se pega su URL. */
  | Base & { type: "gallery"; max: number; folder: string }
  /** Lista ordenada de pares texto + texto: [{name, level}] (p. ej. idiomas). */
  | Base & { type: "pairs"; max: number; namePlaceholder: string; levelPlaceholder: string; nameMax: number; levelMax: number; addLabel: string };

type Link = { label: string; url: string };
type Picture = { url: string; caption: string };
type Pair = { name: string; level: string };

/** Idiomas que se editan: con la traducción en pausa solo español (los valores en inglés se conservan). */
const EDIT_LOCALES = i18nEnabled ? (["es", "en"] as const) : (["es"] as const);

type Row = Record<string, unknown> & { id?: string };

export function ResourceManager({ path, fields, title, describe, icon, defaults, single }: {
  path: string; fields: Field[]; title: string; describe: (r: Row) => { primary: string; secondary?: string; badge?: string };
  icon: React.ReactNode; defaults: Row; single?: boolean;
}) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Row | null>(null);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const q = useQuery({ queryKey: ["admin", path], queryFn: () => adminFetch<Row[] | Row>(`/admin/portfolio/${path}`) });
  const rows: Row[] = Array.isArray(q.data) ? q.data : q.data ? [q.data] : [];

  const save = useMutation({
    mutationFn: (r: Row) => single
      ? adminFetch(`/admin/portfolio/${path}`, { method: "PUT", body: json(r) })
      : r.id ? adminFetch(`/admin/portfolio/${path}/${r.id}`, { method: "PUT", body: json(r) }) : adminFetch(`/admin/portfolio/${path}`, { method: "POST", body: json(r) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", path] }); toast.success("Guardado · la web se revalida sola"); setEditing(null); },
    onError: (e) => { setServerErrors(apiFieldErrors(e)); toast.error(e.message); },
  });
  const remove = useMutation({
    mutationFn: (id: string) => adminFetch(`/admin/portfolio/${path}/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", path] }); toast.success("Eliminado"); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      {!single && <div className="flex justify-end"><Button variant="secondary" onClick={() => setEditing({ ...defaults })}><Plus className="h-4 w-4" aria-hidden="true" />Añadir</Button></div>}
      {q.isPending ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
        : rows.length === 0 ? <EmptyState icon={icon} title={`Sin ${title.toLowerCase()}`} action={<Button variant="secondary" onClick={() => setEditing({ ...defaults })}>Añadir el primero</Button>} />
        : (
          <ul className="card divide-y divide-line">
            {rows.map((r, i) => {
              const d = describe(r);
              return (
                <li key={r.id ?? i} className="flex items-center gap-4 px-5 py-4">
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{d.primary}</p>{d.secondary && <p className="truncate text-sm text-muted">{d.secondary}</p>}</div>
                  {d.badge && <Badge>{d.badge}</Badge>}
                  {single ? <Button variant="ghost" size="sm" onClick={() => setEditing(r)}><Pencil className="h-4 w-4" aria-hidden="true" />Editar</Button> : (
                    <Menu label="Acciones" items={[
                      { label: "Editar", icon: <Pencil className="h-4 w-4" />, onSelect: () => setEditing(r) },
                      { label: "Eliminar", icon: <Trash2 className="h-4 w-4" />, danger: true, onSelect: () => r.id && confirm("¿Eliminar?") && remove.mutate(r.id) },
                    ]} trigger={(p) => <button type="button" {...p} aria-label="Acciones" className={buttonStyles({ variant: "ghost", size: "icon", className: "h-9 w-9" })}><EllipsisVertical className="h-4 w-4" aria-hidden="true" /></button>} />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      {editing && <FormModal fields={fields} initial={editing} title={title} single={single} busy={save.isPending} serverErrors={serverErrors}
        onClose={() => { setEditing(null); setServerErrors({}); }} onSave={(r) => { setServerErrors({}); save.mutate(r); }} />}
    </div>
  );
}

const REQUIRED = "Este campo es obligatorio";
const URL_MSG = "Debe ser una URL completa que empiece por https://";

/**
 * Validación en el navegador con las mismas reglas que la API (la API vuelve a validar: esto solo evita el viaje y
 * marca los campos antes de enviar). Devuelve un mensaje por campo.
 */
export function validate(fields: Field[], row: Row): FieldErrors {
  const errors: FieldErrors = {};
  const str = (x: unknown) => (typeof x === "string" ? x.trim() : "");
  for (const f of fields) {
    const v = row[f.key];
    let msg: string | undefined;
    switch (f.type) {
      case "text": case "url": case "textarea": case "date": {
        const s = str(v);
        if (!s) { if (f.required) msg = REQUIRED; break; }
        if ((f.type === "text" || f.type === "url" || f.type === "textarea") && f.maxLength && s.length > f.maxLength) msg = `Máximo ${f.maxLength} caracteres (llevas ${s.length})`;
        else if (f.type === "url" && !isHttpUrl(s)) msg = URL_MSG;
        else if (f.type === "text" && f.format === "email" && !isEmail(s)) msg = "Escribe un correo válido, p. ej. nombre@dominio.com";
        else if (f.type === "date" && f.after && str(row[f.after]) && s < str(row[f.after])) {
          const other = fields.find((x) => x.key === f.after)?.label ?? f.after;
          msg = `No puede ser anterior a «${other}»`;
        }
        break;
      }
      case "number": {
        const min = f.min ?? 0;
        if (typeof v === "number" && (v < min || (f.max !== undefined && v > f.max))) msg = f.max !== undefined ? `Debe estar entre ${min} y ${f.max}` : `Debe ser ${min} o más`;
        break;
      }
      case "localized": {
        const map = (v as Record<string, string> | null) ?? {};
        if (f.required && !str(map.es)) msg = "Escribe el texto en español";
        else if (f.maxLength) {
          const long = Object.values(map).find((x) => str(x).length > f.maxLength!);
          if (long) msg = `Máximo ${f.maxLength} caracteres (llevas ${str(long).length})`;
        }
        break;
      }
      case "select":
        if (f.required && !str(v)) msg = "Elige una opción";
        break;
      case "upload": {
        const urls = f.localized ? Object.values((v as Record<string, string> | null) ?? {}) : [v];
        if (f.required && !urls.some((u) => str(u))) msg = REQUIRED;
        else if (urls.some((u) => str(u) && !isHttpUrl(str(u)))) msg = "Sube un archivo o pega una URL que empiece por https://";
        break;
      }
      case "links": {
        const list = (v as Link[] | null) ?? [];
        const i = list.findIndex((l) => !str(l.url) || !isHttpUrl(str(l.url)) || str(l.label).length > 40);
        if (list.length > f.max) msg = `Máximo ${f.max}`;
        else if (i >= 0) {
          const l = list[i]!;
          msg = !str(l.url) ? `Falta la URL del n.º ${i + 1}` : !isHttpUrl(str(l.url)) ? `N.º ${i + 1}: ${URL_MSG}` : `N.º ${i + 1}: el nombre admite máximo 40 caracteres`;
        }
        break;
      }
      case "gallery": {
        const list = (v as Picture[] | null) ?? [];
        const i = list.findIndex((p) => !str(p.url) || !isHttpUrl(str(p.url)) || str(p.caption).length > 120);
        if (list.length > f.max) msg = `Máximo ${f.max} imágenes`;
        else if (i >= 0) {
          const p = list[i]!;
          msg = !str(p.url) ? `Falta subir la imagen ${i + 1}` : !isHttpUrl(str(p.url)) ? `Imagen ${i + 1}: sube un archivo o pega una URL que empiece por https://` : `Imagen ${i + 1}: el pie admite máximo 120 caracteres`;
        }
        break;
      }
      case "pairs": {
        const list = (v as Pair[] | null) ?? [];
        const i = list.findIndex((p) => !str(p.name) || str(p.name).length > f.nameMax || str(p.level).length > f.levelMax);
        if (list.length > f.max) msg = `Máximo ${f.max}`;
        else if (i >= 0) {
          const p = list[i]!;
          msg = !str(p.name) ? `Falta el nombre del n.º ${i + 1}` : str(p.name).length > f.nameMax ? `N.º ${i + 1}: máximo ${f.nameMax} caracteres` : `N.º ${i + 1}: el nivel admite máximo ${f.levelMax} caracteres`;
        }
        break;
      }
      case "socials": {
        const bad = SOCIAL_NETWORKS.find((n) => { const u = str(((v as Record<string, string> | null) ?? {})[n.key]); return u && !isHttpUrl(u); });
        if (bad) msg = `La URL de ${bad.label} debe ser completa (https://…)`;
        break;
      }
    }
    if (msg) errors[f.key] = msg;
  }
  return errors;
}

function FormModal({ fields, initial, title, single, busy, serverErrors, onClose, onSave }: {
  fields: Field[]; initial: Row; title: string; single?: boolean; busy: boolean; serverErrors: FieldErrors; onClose: () => void; onSave: (r: Row) => void;
}) {
  const [row, setRow] = useState<Row>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);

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
    <Modal open onClose={onClose} title={`${single || initial.id ? "Editar" : "Nuevo"} · ${title}`} className="w-[min(94vw,720px)]"
      footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button type="submit" form={formId} variant="primary" disabled={busy}>{busy ? "Guardando…" : "Guardar"}</Button></>}>
      <form id={formId} ref={formRef} noValidate onSubmit={submit} className="space-y-5">
        {fields.some((f) => f.required) && <RequiredNote />}
        {fields.map((f) => {
          const v = row[f.key];
          const error = errors[f.key];
          if (f.type === "toggle") return <Toggle key={f.key} label={f.label} description={typeof f.hint === "string" ? f.hint : undefined} checked={!!v} onChange={(x) => set(f.key, x)} />;
          return (
            <FormField key={f.key} label={f.label} required={f.required} hint={f.hint} error={error}
              aside={(f.type === "text" || f.type === "textarea") && f.maxLength ? `${String(v ?? "").length}/${f.maxLength}` : undefined}>
              {(a) => <Control field={f} value={v} a11y={a} set={(x) => set(f.key, x)} />}
            </FormField>
          );
        })}
      </form>
    </Modal>
  );
}

/** El control de cada tipo de campo. a11y (id, aria-*) va al primer input: el que enfoca la etiqueta. */
function Control({ field: f, value: v, a11y, set }: { field: Field; value: unknown; a11y: ControlProps; set: (v: unknown) => void }) {
  switch (f.type) {
    case "localized":
      return (
        <div className={EDIT_LOCALES.length > 1 ? "grid gap-2 md:grid-cols-2" : "grid gap-2"}>
          {EDIT_LOCALES.map((l, i) => {
            const map = (v as Record<string, string>) ?? {};
            const ph = f.placeholder ?? (EDIT_LOCALES.length > 1 ? l.toUpperCase() : "");
            const props = { ...(i === 0 ? a11y : { "aria-label": `${f.label} (${l.toUpperCase()})` }), className: "input text-sm", placeholder: ph, value: map[l] ?? "" };
            return f.multiline
              ? <textarea key={l} rows={f.rows ?? 5} {...props} onChange={(e) => set({ ...map, [l]: e.target.value })} />
              : <input key={l} {...props} onChange={(e) => set({ ...map, [l]: e.target.value })} />;
          })}
        </div>
      );
    case "upload":
      if (f.localized) {
        const map = (v as Record<string, string>) ?? {};
        return (
          <div className="space-y-2">
            {EDIT_LOCALES.map((l, i) => <UploadInput key={l} a11y={i === 0 ? a11y : undefined} label={EDIT_LOCALES.length > 1 ? `${f.label} (${l.toUpperCase()})` : f.label}
              accept={f.accept} folder={f.folder} value={map[l] ?? ""} onChange={(url) => set({ ...map, [l]: url })} />)}
          </div>
        );
      }
      return <UploadInput a11y={a11y} label={f.label} accept={f.accept} folder={f.folder} value={(v as string) ?? ""} onChange={(url) => set(url || null)} />;
    case "socials":
      return (
        <div className="grid gap-2 md:grid-cols-2">
          {SOCIAL_NETWORKS.map(({ key, label, Icon, placeholder }, i) => {
            const map = (v as Record<string, string>) ?? {};
            const bad = !!map[key] && !isHttpUrl(map[key]!);
            return (
              <div key={key} className="flex items-center gap-2">
                <Icon className="h-4 w-4 shrink-0 text-muted" />
                <input type="url" inputMode="url" {...(i === 0 ? { ...a11y, "aria-invalid": bad ? true : undefined } : { "aria-invalid": bad ? true : undefined })} aria-label={label}
                  className="input text-sm" placeholder={placeholder} value={map[key] ?? ""}
                  onChange={(e) => {
                    const next = { ...map };
                    if (e.target.value.trim()) next[key] = e.target.value.trim(); else delete next[key];
                    set(next);
                  }} />
              </div>
            );
          })}
        </div>
      );
    case "links":
      return <LinksInput a11y={a11y} field={f} value={(v as Link[] | null) ?? []} onChange={set} />;
    case "gallery":
      return <GalleryInput a11y={a11y} field={f} value={(v as Picture[] | null) ?? []} onChange={set} />;
    case "pairs":
      return <PairsInput a11y={a11y} field={f} value={(v as Pair[] | null) ?? []} onChange={set} />;
    case "textarea":
      return <textarea {...a11y} rows={4} className="input text-sm" placeholder={f.placeholder} value={(v as string) ?? ""} onChange={(e) => set(e.target.value)} />;
    case "list":
      return <ListInput a11y={a11y} label={f.label} placeholder={f.placeholder} value={(v as string[]) ?? []} onChange={set} />;
    case "select":
      return (
        // Vacío se guarda como null (la API no acepta "" en un enum); una opción con value "" permite volver a «sin indicar»
        <select {...a11y} className="input text-sm" value={(v as string) ?? ""} onChange={(e) => set(e.target.value || null)}>
          {!(v as string) && !f.options.some((o) => typeof o !== "string" && o.value === "") && <option value="" disabled>Elige una opción…</option>}
          {f.options.map((o) => typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    case "number":
      return <NumberInput a11y={a11y} min={f.min ?? 0} max={f.max} value={v as number | null | undefined} onChange={set} />;
    case "toggle":
      return null;
    default:
      return (
        <input {...a11y} type={f.type === "text" && f.format === "email" ? "email" : f.type} inputMode={f.type === "url" ? "url" : undefined}
          className="input text-sm" placeholder={f.placeholder ?? (f.type === "url" ? "https://…" : undefined)} value={(v as string) ?? ""}
          onChange={(e) => set(e.target.value || null)} />
      );
  }
}

/** Campos numéricos vacíos → su mínimo: la API los recibe como int y un null no es un número válido. */
function withNumbers(row: Row, fields: Field[]): Row {
  const out = { ...row };
  for (const f of fields) if (f.type === "number" && (out[f.key] === null || out[f.key] === undefined)) out[f.key] = f.optional ? null : f.min ?? 0;
  return out;
}

/**
 * Entero sin signo ni decimales. Se puede vaciar mientras se escribe (antes Number("") devolvía 0 y el cero no se
 * borraba); al salir del campo se normaliza el texto ("01" → "1"), porque React no reescribe un input number cuyo
 * texto ya vale lo mismo que el estado.
 */
function NumberInput({ a11y, min, max, value, onChange }: { a11y: ControlProps; min: number; max?: number; value: number | null | undefined; onChange: (n: number | null) => void }) {
  const clamp = (n: number) => Math.min(max ?? Number.MAX_SAFE_INTEGER, Math.max(min, Math.trunc(n)));
  return (
    <input {...a11y} type="number" inputMode="numeric" step={1} min={min} max={max} className="input text-sm"
      value={value ?? ""}
      onKeyDown={(e) => { if (["-", "+", "e", "E", ".", ","].includes(e.key)) e.preventDefault(); }}
      onChange={(e) => {
        const raw = e.target.value;
        onChange(raw === "" || Number.isNaN(Number(raw)) ? null : clamp(Number(raw)));
      }}
      onBlur={(e) => { e.currentTarget.value = value == null ? "" : String(value); }} />
  );
}

/** Campo de archivo: sube a MinIO (la API valida el tipo real y el tamaño) y guarda la URL; también acepta pegar una URL. */
function UploadInput({ a11y, label, accept, folder, value, onChange }: { a11y?: ControlProps; label: string; accept: "image" | "pdf"; folder: string; value: string; onChange: (url: string) => void }) {
  const [busy, setBusy] = useState(false);
  const pick = async (file: File) => {
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const r = await adminFetch<{ url: string }>(`/admin/media?folder=${encodeURIComponent(folder)}`, { method: "POST", body: form });
      onChange(r.url);
      toast.success("Archivo subido");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-center gap-3 rounded-[var(--radius-md)] border border-line p-2">
      <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-sm)] bg-surface-2 text-muted">
        {/* eslint-disable-next-line @next/next/no-img-element -- vista previa de una URL arbitraria del panel */}
        {value && accept === "image" ? <img src={value} alt="" className="h-full w-full object-cover" /> : <FileText className="h-5 w-5" aria-hidden="true" />}
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <input {...a11y} aria-label={a11y ? undefined : `${label}: URL`} type="url" inputMode="url" className="input h-9 text-xs" placeholder="https://… o sube un archivo" value={value} onChange={(e) => onChange(e.target.value)} />
        <div className="flex items-center gap-3 text-xs">
          <label className={buttonStyles({ variant: "secondary", size: "sm", className: busy ? "pointer-events-none opacity-60" : "cursor-pointer" })}>
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />{busy ? "Subiendo…" : value ? "Reemplazar" : "Subir"}
            <input type="file" className="sr-only" accept={accept === "image" ? "image/png,image/jpeg,image/webp,image/avif" : "application/pdf"}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) void pick(f); e.target.value = ""; }} />
          </label>
          {value && <a href={value} target="_blank" rel="noreferrer" className="text-primary hover:underline">Ver</a>}
          {value && <button type="button" onClick={() => onChange("")} className="text-muted hover:text-danger">Quitar</button>}
        </div>
      </div>
    </div>
  );
}

/** "Java, Spring Boot" ↔ ["Java", "Spring Boot"]. Guarda el texto tal cual se escribe: re-armarlo en cada tecla borraba la coma recién escrita. */
export function parseList(text: string) {
  return text.split(",").map((x) => x.trim()).filter(Boolean);
}

/** Mueve el elemento i una posición (d = -1 sube, 1 baja). */
function move<T>(list: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j]!, next[i]!];
  return next;
}

function RowActions({ i, n, what, onMove, onRemove }: { i: number; n: number; what: string; onMove: (d: number) => void; onRemove: () => void }) {
  const icon = buttonStyles({ variant: "ghost", size: "icon", className: "h-9 w-9 shrink-0" });
  return (
    <div className="flex shrink-0 items-center">
      <button type="button" className={icon} disabled={i === 0} onClick={() => onMove(-1)} aria-label={`Subir ${what} ${i + 1}`}><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
      <button type="button" className={icon} disabled={i === n - 1} onClick={() => onMove(1)} aria-label={`Bajar ${what} ${i + 1}`}><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
      <button type="button" className={cn(icon, "hover:text-danger")} onClick={onRemove} aria-label={`Quitar ${what} ${i + 1}`}><X className="h-4 w-4" aria-hidden="true" /></button>
    </div>
  );
}

/** Enlaces con nombre (repositorios): nombre + URL por fila, reordenables. */
function LinksInput({ a11y, field: f, value, onChange }: { a11y: ControlProps; field: Extract<Field, { type: "links" }>; value: Link[]; onChange: (v: Link[]) => void }) {
  const set = (i: number, patch: Partial<Link>) => onChange(value.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <div className="space-y-2">
      {value.map((l, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-line p-2 sm:flex-row sm:items-center">
          <input {...(i === 0 ? a11y : {})} aria-label={`Nombre ${i + 1}`} className="input h-9 text-sm sm:w-56" maxLength={40}
            placeholder={f.labelPlaceholder} value={l.label} onChange={(e) => set(i, { label: e.target.value })} />
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <input type="url" inputMode="url" aria-label={`URL ${i + 1}`} className="input h-9 min-w-0 flex-1 text-sm" placeholder={f.placeholder ?? "https://github.com/usuario/repo"}
              value={l.url} onChange={(e) => set(i, { url: e.target.value.trim() })} />
            <RowActions i={i} n={value.length} what="el enlace" onMove={(d) => onChange(move(value, i, d))} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
          </div>
        </div>
      ))}
      {value.length < f.max && (
        <Button variant="secondary" size="sm" {...(value.length === 0 ? a11y : {})} onClick={() => onChange([...value, { label: "", url: "" }])}>
          <Plus className="h-4 w-4" aria-hidden="true" />{f.addLabel}
        </Button>
      )}
    </div>
  );
}

/** Galería: cada fila sube (o pega) una imagen y lleva un pie opcional; el orden de la lista es el de la web. */
function GalleryInput({ a11y, field: f, value, onChange }: { a11y: ControlProps; field: Extract<Field, { type: "gallery" }>; value: Picture[]; onChange: (v: Picture[]) => void }) {
  const set = (i: number, patch: Partial<Picture>) => onChange(value.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  return (
    <div className="space-y-2">
      {value.map((p, i) => (
        <div key={i} className="space-y-2 rounded-[var(--radius-md)] border border-line p-2">
          <div className="flex items-start gap-1">
            <div className="min-w-0 flex-1">
              <UploadInput a11y={i === 0 ? a11y : undefined} label={`Imagen ${i + 1}`} accept="image" folder={f.folder} value={p.url} onChange={(url) => set(i, { url })} />
            </div>
            <RowActions i={i} n={value.length} what="la imagen" onMove={(d) => onChange(move(value, i, d))} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
          </div>
          <input aria-label={`Pie de la imagen ${i + 1}`} className="input h-9 text-sm" maxLength={120} placeholder="Pie opcional, p. ej. «Panel de administración»"
            value={p.caption} onChange={(e) => set(i, { caption: e.target.value })} />
        </div>
      ))}
      {value.length < f.max && (
        <Button variant="secondary" size="sm" {...(value.length === 0 ? a11y : {})} onClick={() => onChange([...value, { url: "", caption: "" }])}>
          <Plus className="h-4 w-4" aria-hidden="true" />Añadir imagen ({value.length}/{f.max})
        </Button>
      )}
    </div>
  );
}

/** Pares nombre + nivel (idiomas), reordenables. */
function PairsInput({ a11y, field: f, value, onChange }: { a11y: ControlProps; field: Extract<Field, { type: "pairs" }>; value: Pair[]; onChange: (v: Pair[]) => void }) {
  const set = (i: number, patch: Partial<Pair>) => onChange(value.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  return (
    <div className="space-y-2">
      {value.map((p, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-line p-2 sm:flex-row sm:items-center">
          <input {...(i === 0 ? a11y : {})} aria-label={`Nombre ${i + 1}`} className="input h-9 text-sm sm:w-48" maxLength={f.nameMax}
            placeholder={f.namePlaceholder} value={p.name} onChange={(e) => set(i, { name: e.target.value })} />
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <input aria-label={`Nivel ${i + 1}`} className="input h-9 min-w-0 flex-1 text-sm" maxLength={f.levelMax} placeholder={f.levelPlaceholder}
              value={p.level} onChange={(e) => set(i, { level: e.target.value })} />
            <RowActions i={i} n={value.length} what="el elemento" onMove={(d) => onChange(move(value, i, d))} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
          </div>
        </div>
      ))}
      {value.length < f.max && (
        <Button variant="secondary" size="sm" {...(value.length === 0 ? a11y : {})} onClick={() => onChange([...value, { name: "", level: "" }])}>
          <Plus className="h-4 w-4" aria-hidden="true" />{f.addLabel}
        </Button>
      )}
    </div>
  );
}

export function ListInput({ a11y, label, placeholder, value, onChange }: { a11y?: ControlProps; label: string; placeholder?: string; value: string[]; onChange: (list: string[]) => void }) {
  const [text, setText] = useState(() => value.join(", "));
  return (
    <input {...a11y} aria-label={a11y ? undefined : label} className="input text-sm" placeholder={placeholder ?? "Separado por comas: Java, Spring Boot, Docker"} value={text}
      onChange={(e) => { setText(e.target.value); onChange(parseList(e.target.value)); }}
      onBlur={() => setText(parseList(text).join(", "))} />
  );
}
