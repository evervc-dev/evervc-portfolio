"use client";
import { useId } from "react";
import { cn } from "@/lib/cn";

export function Toggle({ checked, onChange, label, description, className }: {
  checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      <div>
        <label htmlFor={id} className="text-sm font-medium">{label}</label>
        {description && <p className="text-xs text-muted">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative h-7 w-12 shrink-0 rounded-full border transition-colors", checked ? "border-primary bg-primary" : "border-line bg-surface-2")}
      >
        {/* Anclado con left-0: sin él, el botón centra el círculo y el desplazamiento lo saca del riel.
            Riel interior 46 px (48 − 2 de borde), círculo 22 px: 2 px de margen a cada lado. */}
        <span aria-hidden="true" className={cn("pointer-events-none absolute top-0.5 left-0 h-5.5 w-5.5 rounded-full bg-white shadow transition-transform duration-200", checked ? "translate-x-[22px]" : "translate-x-0.5")} />
      </button>
    </div>
  );
}
