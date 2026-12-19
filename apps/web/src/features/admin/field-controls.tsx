"use client";
import { ArrowDown, ArrowUp, FileText, Plus, Upload, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { SOCIAL_NETWORKS } from "@/components/brand/social-links";
import { adminFetch } from "./admin-api";
import { FormField, isHttpUrl, type ControlProps } from "./form-field";
import { Toggle } from "@/components/ui/toggle";
import { EDIT_LOCALES, type Field, type Link, type OrderItem, type Pair, type Picture, type Row } from "./fields";

/** El control de cada tipo de campo. a11y (id, aria-*) va al primer input: el que enfoca la etiqueta. */
export function Control({ field: f, value: v, a11y, set }: { field: Field; value: unknown; a11y: ControlProps; set: (v: unknown) => void }) {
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
    case "order":
      return <OrderInput a11y={a11y} field={f} value={(v as OrderItem[] | null) ?? []} onChange={set} />;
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
export function withNumbers(row: Row, fields: Field[]): Row {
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

/**
 * Orden + visibilidad de un conjunto fijo (secciones de la portada). Siempre muestra todas las claves de labels:
 * las que falten en el valor se añaden al final, visibles. No se pueden quitar, solo ocultar.
 */
function OrderInput({ a11y, field: f, value, onChange }: { a11y: ControlProps; field: Extract<Field, { type: "order" }>; value: OrderItem[]; onChange: (v: OrderItem[]) => void }) {
  const keys = Object.keys(f.labels);
  const items = [...value.filter((it) => keys.includes(it.key)), ...keys.filter((k) => !value.some((it) => it.key === k)).map((key) => ({ key, visible: true }))];
  const icon = buttonStyles({ variant: "ghost", size: "icon", className: "h-9 w-9 shrink-0" });
  return (
    <ol {...a11y} className="divide-y divide-line rounded-[var(--radius-md)] border border-line">
      {items.map((it, i) => {
        const label = f.labels[it.key] ?? it.key;
        return (
          <li key={it.key} className="flex items-center gap-2 py-1.5 pr-2 pl-3">
            <span className="w-6 font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
            <span className={cn("min-w-0 flex-1 text-sm", !it.visible && "text-muted line-through")}>{label}</span>
            <button type="button" className={icon} disabled={i === 0} onClick={() => onChange(move(items, i, -1))} aria-label={`Subir ${label}`}><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
            <button type="button" className={icon} disabled={i === items.length - 1} onClick={() => onChange(move(items, i, 1))} aria-label={`Bajar ${label}`}><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
            <Toggle label={`Mostrar ${label}`} className="[&_label]:sr-only" checked={it.visible} onChange={(visible) => onChange(items.map((x, j) => (j === i ? { ...x, visible } : x)))} />
          </li>
        );
      })}
    </ol>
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

/** Un campo completo (etiqueta, ayuda, control y error). Los toggles llevan su propia etiqueta. */
export function FieldView({ field: f, value, error, set, row }: { field: Field; value: unknown; error?: string; set: (v: unknown) => void; row?: Row }) {
  const locked = row && f.locked?.(row);
  if (locked) {
    const text = value && typeof value === "object" ? Object.values(value as Record<string, string>).filter(Boolean).join("\n\n") : String(value ?? "");
    return (
      <FormField label={f.label} hint={locked} error={error}>
        {(a) => <div {...a} tabIndex={0} className="whitespace-pre-line rounded-[var(--radius-md)] border border-line bg-surface-2 px-3 py-2.5 text-sm text-muted">{text || "—"}</div>}
      </FormField>
    );
  }
  if (f.type === "toggle") return <Toggle label={f.label} description={typeof f.hint === "string" ? f.hint : undefined} checked={!!value} onChange={set} />;
  return (
    <FormField label={f.label} required={f.required} hint={f.hint} error={error}
      aside={(f.type === "text" || f.type === "textarea") && f.maxLength ? `${String(value ?? "").length}/${f.maxLength}` : undefined}>
      {(a) => <Control field={f} value={value} a11y={a} set={set} />}
    </FormField>
  );
}
