"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EllipsisVertical, FileText, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Menu } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { Toggle } from "@/components/ui/toggle";
import { SOCIAL_NETWORKS } from "@/components/brand/social-links";
import { i18nEnabled } from "@/i18n/routing";
import { adminFetch, json } from "./admin-api";

/**
 * CRUD declarativo: cada recurso del portafolio se describe con una lista de campos
 * y este componente pinta la lista, el formulario (modal) y las mutaciones.
 */
type Base = { key: string; label: string; hint?: string };
export type Field =
  | Base & { type: "text" | "url" | "date" | "number"; required?: boolean }
  | Base & { type: "textarea" }
  | Base & { type: "localized"; multiline?: boolean; rows?: number; required?: boolean; placeholder?: string }
  | Base & { type: "list" }
  | Base & { type: "toggle" }
  | Base & { type: "select"; options: (string | { value: string; label: string })[] }
  /** Sube a MinIO y guarda la URL. Con localized, guarda {es, en} (un archivo por idioma). */
  | Base & { type: "upload"; accept: "image" | "pdf"; folder: string; localized?: boolean }
  /** Mapa red → URL (LinkedIn, GitHub…). */
  | Base & { type: "socials" };

/** Idiomas que se editan: con la traducción en pausa solo español (los valores en inglés se conservan). */
const EDIT_LOCALES = i18nEnabled ? (["es", "en"] as const) : (["es"] as const);

type Row = Record<string, unknown> & { id?: string };

export function ResourceManager({ path, fields, title, describe, icon, defaults, single }: {
  path: string; fields: Field[]; title: string; describe: (r: Row) => { primary: string; secondary?: string; badge?: string };
  icon: React.ReactNode; defaults: Row; single?: boolean;
}) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Row | null>(null);
  const q = useQuery({ queryKey: ["admin", path], queryFn: () => adminFetch<Row[] | Row>(`/admin/portfolio/${path}`) });
  const rows: Row[] = Array.isArray(q.data) ? q.data : q.data ? [q.data] : [];

  const save = useMutation({
    mutationFn: (r: Row) => single
      ? adminFetch(`/admin/portfolio/${path}`, { method: "PUT", body: json(r) })
      : r.id ? adminFetch(`/admin/portfolio/${path}/${r.id}`, { method: "PUT", body: json(r) }) : adminFetch(`/admin/portfolio/${path}`, { method: "POST", body: json(r) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", path] }); toast.success("Guardado · la web se revalida sola"); setEditing(null); },
    onError: (e) => toast.error(e.message),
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
      {editing && <FormModal fields={fields} initial={editing} title={title} single={single} busy={save.isPending} onClose={() => setEditing(null)} onSave={(r) => save.mutate(r)} />}
    </div>
  );
}

function FormModal({ fields, initial, title, single, busy, onClose, onSave }: { fields: Field[]; initial: Row; title: string; single?: boolean; busy: boolean; onClose: () => void; onSave: (r: Row) => void }) {
  const [row, setRow] = useState<Row>(initial);
  const set = (k: string, v: unknown) => setRow((r) => ({ ...r, [k]: v }));
  return (
    <Modal open onClose={onClose} title={`${single || initial.id ? "Editar" : "Nuevo"} · ${title}`} className="w-[min(94vw,720px)]"
      footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button variant="primary" disabled={busy} onClick={() => onSave(row)}>Guardar</Button></>}>
      <div className="space-y-4">
        {fields.map((f) => {
          const v = row[f.key];
          if (f.type === "toggle") return <Toggle key={f.key} label={f.label} description={f.hint} checked={!!v} onChange={(x) => set(f.key, x)} />;
          return (
            <div key={f.key} className="space-y-1.5">
              <span className="text-sm font-medium">{f.label}</span>
              {f.hint && <p className="text-xs text-muted">{f.hint}</p>}
              {f.type === "localized" ? (
                <div className={EDIT_LOCALES.length > 1 ? "grid gap-2 md:grid-cols-2" : "grid gap-2"}>
                  {EDIT_LOCALES.map((l) => {
                    const val = ((v as Record<string, string>) ?? {})[l] ?? "";
                    const onChange = (x: string) => set(f.key, { ...((v as Record<string, string>) ?? {}), [l]: x });
                    const ph = f.placeholder ?? (EDIT_LOCALES.length > 1 ? l.toUpperCase() : "");
                    return (
                      <label key={l} className="block">
                        <span className="sr-only">{f.label} {l}</span>
                        {f.multiline ? <textarea rows={f.rows ?? 5} className="input text-sm" placeholder={ph} value={val} onChange={(e) => onChange(e.target.value)} />
                          : <input className="input text-sm" placeholder={ph} value={val} onChange={(e) => onChange(e.target.value)} />}
                      </label>
                    );
                  })}
                </div>
              ) : f.type === "upload" ? (
                f.localized ? (
                  <div className="space-y-2">
                    {EDIT_LOCALES.map((l) => {
                      const map = (v as Record<string, string>) ?? {};
                      return <UploadInput key={l} label={EDIT_LOCALES.length > 1 ? `${f.label} (${l.toUpperCase()})` : f.label} accept={f.accept} folder={f.folder}
                        value={map[l] ?? ""} onChange={(url) => set(f.key, { ...map, [l]: url })} />;
                    })}
                  </div>
                ) : <UploadInput label={f.label} accept={f.accept} folder={f.folder} value={(v as string) ?? ""} onChange={(url) => set(f.key, url || null)} />
              ) : f.type === "socials" ? (
                <div className="grid gap-2 md:grid-cols-2">
                  {SOCIAL_NETWORKS.map(({ key, label, Icon, placeholder }) => {
                    const map = (v as Record<string, string>) ?? {};
                    return (
                      <label key={key} className="flex items-center gap-2">
                        <Icon className="h-4 w-4 shrink-0 text-muted" />
                        <span className="sr-only">{label}</span>
                        <input type="url" className="input text-sm" placeholder={placeholder} value={map[key] ?? ""}
                          onChange={(e) => {
                            const next = { ...map };
                            if (e.target.value.trim()) next[key] = e.target.value.trim(); else delete next[key];
                            set(f.key, next);
                          }} />
                      </label>
                    );
                  })}
                </div>
              ) : f.type === "textarea" ? (
                <textarea aria-label={f.label} rows={4} className="input text-sm" value={(v as string) ?? ""} onChange={(e) => set(f.key, e.target.value)} />
              ) : f.type === "list" ? (
                <ListInput label={f.label} value={(v as string[]) ?? []} onChange={(list) => set(f.key, list)} />
              ) : f.type === "select" ? (
                <select aria-label={f.label} className="input text-sm" value={(v as string) ?? ""} onChange={(e) => set(f.key, e.target.value)}>
                  {!(v as string) && <option value="" disabled>Elige una opción…</option>}
                  {f.options.map((o) => typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <input aria-label={f.label} type={f.type} className="input text-sm" value={(v as string | number) ?? ""}
                  onChange={(e) => set(f.key, f.type === "number" ? Number(e.target.value) : e.target.value || null)} />
              )}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

/** Campo de archivo: sube a MinIO (la API valida el tipo real y el tamaño) y guarda la URL; también acepta pegar una URL. */
function UploadInput({ label, accept, folder, value, onChange }: { label: string; accept: "image" | "pdf"; folder: string; value: string; onChange: (url: string) => void }) {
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
        <input aria-label={`${label}: URL`} type="url" className="input h-9 text-xs" placeholder="https://… o sube un archivo" value={value} onChange={(e) => onChange(e.target.value)} />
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

export function ListInput({ label, value, onChange }: { label: string; value: string[]; onChange: (list: string[]) => void }) {
  const [text, setText] = useState(() => value.join(", "));
  return (
    <input aria-label={label} className="input text-sm" placeholder="Separado por comas: Java, Spring Boot, Docker" value={text}
      onChange={(e) => { setText(e.target.value); onChange(parseList(e.target.value)); }}
      onBlur={() => setText(parseList(text).join(", "))} />
  );
}
