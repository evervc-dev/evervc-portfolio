"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EllipsisVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Menu } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { Toggle } from "@/components/ui/toggle";
import { adminFetch, json } from "./admin-api";

/**
 * CRUD declarativo: cada recurso del portafolio se describe con una lista de campos
 * y este componente pinta la lista, el formulario (modal) y las mutaciones.
 */
export type Field =
  | { key: string; label: string; type: "text" | "url" | "date" | "number"; required?: boolean }
  | { key: string; label: string; type: "textarea" }
  | { key: string; label: string; type: "localized"; multiline?: boolean; required?: boolean }
  | { key: string; label: string; type: "list" }
  | { key: string; label: string; type: "toggle" }
  | { key: string; label: string; type: "select"; options: string[] };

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
      {editing && <FormModal fields={fields} initial={editing} title={title} busy={save.isPending} onClose={() => setEditing(null)} onSave={(r) => save.mutate(r)} />}
    </div>
  );
}

function FormModal({ fields, initial, title, busy, onClose, onSave }: { fields: Field[]; initial: Row; title: string; busy: boolean; onClose: () => void; onSave: (r: Row) => void }) {
  const [row, setRow] = useState<Row>(initial);
  const set = (k: string, v: unknown) => setRow((r) => ({ ...r, [k]: v }));
  return (
    <Modal open onClose={onClose} title={`${initial.id ? "Editar" : "Nuevo"} · ${title}`} className="w-[min(94vw,720px)]"
      footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button variant="primary" disabled={busy} onClick={() => onSave(row)}>Guardar</Button></>}>
      <div className="max-h-[62vh] space-y-4 overflow-y-auto pr-1">
        {fields.map((f) => {
          const v = row[f.key];
          if (f.type === "toggle") return <Toggle key={f.key} label={f.label} checked={!!v} onChange={(x) => set(f.key, x)} />;
          return (
            <div key={f.key} className="space-y-1.5">
              <span className="text-sm font-medium">{f.label}</span>
              {f.type === "localized" ? (
                <div className="grid gap-2 md:grid-cols-2">
                  {(["es", "en"] as const).map((l) => {
                    const val = ((v as Record<string, string>) ?? {})[l] ?? "";
                    const onChange = (x: string) => set(f.key, { ...((v as Record<string, string>) ?? {}), [l]: x });
                    return (
                      <label key={l} className="block">
                        <span className="sr-only">{f.label} {l}</span>
                        {f.multiline ? <textarea rows={5} className="input text-sm" placeholder={l.toUpperCase()} value={val} onChange={(e) => onChange(e.target.value)} />
                          : <input className="input text-sm" placeholder={l.toUpperCase()} value={val} onChange={(e) => onChange(e.target.value)} />}
                      </label>
                    );
                  })}
                </div>
              ) : f.type === "textarea" ? (
                <textarea aria-label={f.label} rows={4} className="input text-sm" value={(v as string) ?? ""} onChange={(e) => set(f.key, e.target.value)} />
              ) : f.type === "list" ? (
                <input aria-label={f.label} className="input text-sm" placeholder="Separado por comas" value={((v as string[]) ?? []).join(", ")}
                  onChange={(e) => set(f.key, e.target.value.split(",").map((x) => x.trim()).filter(Boolean))} />
              ) : f.type === "select" ? (
                <select aria-label={f.label} className="input text-sm" value={(v as string) ?? ""} onChange={(e) => set(f.key, e.target.value)}>
                  {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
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
