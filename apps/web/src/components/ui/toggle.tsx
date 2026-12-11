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
        <span className={cn("absolute top-0.5 h-5.5 w-5.5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[22px]" : "translate-x-0.5")} />
      </button>
    </div>
  );
}
