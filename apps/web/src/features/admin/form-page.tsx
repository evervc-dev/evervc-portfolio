"use client";
import { ArrowLeft, ArrowRight, CircleAlert, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button, buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { FieldView, withNumbers } from "./field-controls";
import { focusFirstError, RequiredNote, type FieldErrors } from "./form-field";
import type { Field, FormSection, Row } from "./fields";
import { validate } from "./validation";

/** Campos de cada sección (un campo sin section va a la primera). */
export function groupBySection(fields: Field[], sections: FormSection[]) {
  const first = sections[0]?.id;
  return sections.map((s) => ({ ...s, fields: fields.filter((f) => (f.section ?? first) === s.id) }));
}

/** Errores por sección: cuántos campos con error hay en cada una. */
export function errorsBySection(fields: Field[], sections: FormSection[], errors: FieldErrors) {
  const first = sections[0]?.id;
  const out: Record<string, number> = {};
  for (const f of fields) if (errors[f.key]) out[f.section ?? first ?? ""] = (out[f.section ?? first ?? ""] ?? 0) + 1;
  return out;
}

/**
 * Formulario largo a pantalla completa.
 * - Escritorio: una columna de lectura con las secciones apiladas e índice lateral fijo (marca la sección visible
 *   y el número de errores de cada una).
 * - Móvil: una sección por paso, con barra de progreso tocable para saltar a cualquier paso. Al editar, «Guardar»
 *   siempre está disponible; al crear, se avanza con «Siguiente» (valida el paso) y se guarda en el último.
 * Campos half comparten fila en pantallas medianas; el resto ocupa todo el ancho.
 */
export function FormPage({ fields, sections, initial, baseline, heading, backLabel, isNew, busy, serverErrors, onClose, onSave, onChange }: {
  fields: Field[]; sections: FormSection[]; initial: Row; baseline?: Row; heading: string; backLabel: string; isNew: boolean; busy: boolean;
  serverErrors: FieldErrors; onClose: (dirty: boolean) => void; onSave: (r: Row) => void; onChange?: (r: Row, dirty: boolean) => void;
}) {
  const [row, setRow] = useState<Row>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [step, setStep] = useState(0);
  const [active, setActive] = useState(sections[0]?.id);
  const [focusTick, setFocusTick] = useState(0);
  const formId = useId();
  const titleId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const original = useRef(JSON.stringify(baseline ?? initial));
  const groups = useMemo(() => groupBySection(fields, sections), [fields, sections]);
  const counts = errorsBySection(fields, sections, errors);
  const dirty = JSON.stringify(row) !== original.current;
  const last = step === groups.length - 1;

  useEffect(() => { onChange?.(row, dirty); }, [row, dirty, onChange]);

  // Bloquea el scroll de la página de fondo y avisa al cerrar la pestaña con cambios sin guardar
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Esc cierra (con la misma confirmación que el botón)
  useEffect(() => {
    // Con un diálogo abierto (p. ej. la confirmación) Esc es suyo
    // preventDefault: si no, la misma pulsación cerraría al instante la confirmación que se acaba de abrir
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("[data-menu-open], dialog[open]")) return;
      e.preventDefault();
      onClose(dirty);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, onClose]);

  // Índice de escritorio: marca la sección que se está leyendo. Es la última cuyo inicio pasó el 30 % superior de
  // la vista; al llegar al final, la última (las secciones cortas del final nunca llegan arriba). Tras pulsar el
  // índice manda el clic hasta que la persona vuelva a desplazarse, y al enfocar un campo se marca su sección.
  const manual = useRef(true);
  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const sectionsEls = () => [...root.querySelectorAll<HTMLElement>("[data-section]")];
    const onScroll = () => {
      if (!manual.current) return;
      const els = sectionsEls();
      if (!els.length) return;
      if (root.scrollTop > 0 && root.scrollTop + root.clientHeight >= root.scrollHeight - 4) {
        setActive(els.at(-1)!.dataset.section);
        return;
      }
      const line = root.getBoundingClientRect().top + root.clientHeight * 0.3;
      let current = els[0]!;
      for (const el of els) if (el.getBoundingClientRect().top <= line) current = el;
      setActive(current.dataset.section);
    };
    const takeOver = () => { manual.current = true; };
    const onFocus = (e: FocusEvent) => {
      const sec = (e.target as HTMLElement).closest<HTMLElement>("[data-section]")?.dataset.section;
      if (sec) setActive(sec);
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    root.addEventListener("wheel", takeOver, { passive: true });
    root.addEventListener("touchmove", takeOver, { passive: true });
    root.addEventListener("keydown", takeOver);
    root.addEventListener("focusin", onFocus);
    return () => {
      root.removeEventListener("scroll", onScroll);
      root.removeEventListener("wheel", takeOver);
      root.removeEventListener("touchmove", takeOver);
      root.removeEventListener("keydown", takeOver);
      root.removeEventListener("focusin", onFocus);
    };
  }, []);

  // Errores de la API (p. ej. slug repetido): se muestran igual que los del navegador
  useEffect(() => {
    if (!Object.keys(serverErrors).length) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza la respuesta de la API con el formulario
    setErrors(serverErrors);
    goToFirstError(serverErrors);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo cuando llegan errores nuevos
  }, [serverErrors]);

  // Tras cambiar de paso por un error, enfoca el campo (ya pintado)
  useEffect(() => { if (focusTick) focusFirstError(formRef.current); }, [focusTick]);

  const set = (k: string, v: unknown) => {
    setRow((r) => ({ ...r, [k]: v }));
    setErrors((e) => { if (!(k in e)) return e; const next = { ...e }; delete next[k]; return next; });
  };

  function goToFirstError(found: FieldErrors) {
    const i = groups.findIndex((g) => g.fields.some((f) => found[f.key]));
    if (i >= 0) setStep(i);
    setFocusTick((t) => t + 1);
  }

  const goTo = (i: number) => {
    setStep(i);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  const jump = (id: string) => {
    manual.current = false;
    setActive(id);
    document.getElementById(`${formId}-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // Al crear en móvil, «Siguiente» es el botón de envío hasta el último paso: valida solo el paso actual
    const creatingStep = isNew && !last && window.matchMedia("(max-width: 1023px)").matches;
    const scope = creatingStep ? groups[step]!.fields : fields;
    const found = validate(scope, row);
    setErrors((prev) => ({ ...(creatingStep ? prev : {}), ...found }));
    const n = Object.keys(found).length;
    if (n) {
      toast.error(n === 1 ? "Revisa el campo marcado" : `Revisa los ${n} campos marcados`);
      goToFirstError(found);
      return;
    }
    if (creatingStep) { goTo(step + 1); return; }
    onSave(withNumbers(row, fields));
  };

  const current = groups[step];
  return (
    <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="fixed inset-0 z-50 flex flex-col bg-bg">
      {/* Cabecera: cerrar y título. Guardar vive solo en la barra inferior (un CTA por vista) */}
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-line px-4 md:px-6">
        <button type="button" onClick={() => onClose(dirty)} aria-label={`Cerrar y volver a ${backLabel}`}
          className={buttonStyles({ variant: "ghost", size: "icon", className: "h-11 w-11 shrink-0" })}>
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-xs text-muted">{backLabel}</p>
          <h1 id={titleId} className="truncate font-semibold">{heading}</h1>
        </div>
        {dirty && <span className="hidden font-mono text-xs text-muted sm:inline">Cambios sin guardar</span>}
      </header>

      {/* Móvil: progreso por pasos (cada segmento lleva a su paso) */}
      <div className="shrink-0 border-b border-line px-4 pt-3 pb-2 lg:hidden">
        <p className="flex items-baseline justify-between gap-3 text-sm">
          <span className="truncate font-medium">{current?.title}</span>
          <span className="shrink-0 font-mono text-xs text-muted" aria-live="polite">Paso {step + 1} de {groups.length}</span>
        </p>
        <div className="mt-1 flex gap-1" role="tablist" aria-label="Pasos del formulario">
          {groups.map((g, i) => (
            <button key={g.id} type="button" role="tab" aria-selected={i === step} aria-label={`Paso ${i + 1}: ${g.title}${counts[g.id] ? ` (${counts[g.id]} con error)` : ""}`}
              onClick={() => goTo(i)} className="group flex h-6 flex-1 items-center">
              <span className={cn("h-1.5 w-full rounded-full transition-colors",
                counts[g.id] ? "bg-danger" : i <= step ? "bg-primary" : "bg-line group-hover:bg-muted/40")} />
            </button>
          ))}
        </div>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto grid max-w-5xl gap-10 px-4 py-6 md:px-6 lg:grid-cols-[200px_minmax(0,1fr)] lg:py-10">
          {/* Escritorio: índice de secciones */}
          <nav aria-label="Secciones del formulario" className="hidden lg:block">
            <ol className="sticky top-0 space-y-1">
              {groups.map((g) => (
                <li key={g.id}>
                  <button type="button" onClick={() => jump(g.id)} aria-current={active === g.id ? "true" : undefined}
                    className={cn("flex min-h-10 w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] border-l-2 px-3 text-left text-sm",
                      active === g.id ? "border-primary bg-surface font-medium text-fg" : "border-transparent text-muted hover:text-fg")}>
                    <span className="truncate">{g.title}</span>
                    {counts[g.id] ? <span className="inline-flex items-center gap-1 font-mono text-xs text-danger"><CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />{counts[g.id]}</span> : null}
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          <form id={formId} ref={formRef} noValidate onSubmit={submit} className="min-w-0 max-w-2xl space-y-10">
            {fields.some((f) => f.required) && <RequiredNote />}
            {groups.map((g, i) => (
              <section key={g.id} id={`${formId}-${g.id}`} data-section={g.id} aria-labelledby={`${formId}-${g.id}-t`}
                className={cn("scroll-mt-6 space-y-5", i !== step && "hidden lg:block")}>
                <div className={cn("space-y-1 border-b border-line pb-3", !g.description && "max-lg:hidden")}>
                  {/* En móvil el título ya está en la barra de pasos: se deja solo para lectores de pantalla */}
                  <h2 id={`${formId}-${g.id}-t`} className="text-lg font-semibold tracking-tight max-lg:sr-only">{g.title}</h2>
                  {g.description && <p className="text-sm text-muted">{g.description}</p>}
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  {g.fields.map((f) => (
                    <div key={f.key} className={f.half ? "min-w-0" : "min-w-0 md:col-span-2"}>
                      <FieldView field={f} value={row[f.key]} error={errors[f.key]} set={(v) => set(f.key, v)} row={row} />
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </form>
        </div>
      </div>

      {/* Barra inferior fija, alineada con la columna del formulario: Cancelar y Guardar juntos a la derecha
          (escritorio); en móvil, anterior / siguiente a la izquierda y Guardar a la derecha */}
      <footer className="shrink-0 border-t border-line bg-bg">
        <div className="mx-auto max-w-5xl px-4 py-3 md:px-6 lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10">
          <div className="hidden lg:block" />
          <div className="flex max-w-2xl items-center gap-2">
            <div className="flex items-center gap-1 lg:hidden">
              <button type="button" disabled={step === 0} onClick={() => goTo(step - 1)} aria-label="Paso anterior"
                className={buttonStyles({ variant: "secondary", size: "icon", className: "h-11 w-11" })}><ArrowLeft className="h-4 w-4" aria-hidden="true" /></button>
              {!(isNew && !last) && (
                <button type="button" disabled={last} onClick={() => goTo(step + 1)} aria-label="Paso siguiente"
                  className={buttonStyles({ variant: "secondary", size: "icon", className: "h-11 w-11" })}><ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
              )}
            </div>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => onClose(dirty)} className="hidden lg:inline-flex">Cancelar</Button>
            {isNew && !last
              ? <Button type="submit" form={formId} variant="primary" className="lg:hidden">Siguiente<ArrowRight className="h-4 w-4" aria-hidden="true" /></Button>
              : <Button type="submit" form={formId} variant="primary" disabled={busy} className="lg:hidden">{busy ? "Guardando…" : "Guardar"}</Button>}
            <Button type="submit" form={formId} variant="primary" disabled={busy} className="hidden lg:inline-flex">{busy ? "Guardando…" : "Guardar"}</Button>
          </div>
        </div>
      </footer>
    </div>
  );
}
