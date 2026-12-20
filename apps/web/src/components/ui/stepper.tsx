import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export interface Step { title: string; description?: string; meta?: string }

/** Stepper horizontal (flujos: login 2FA) o vertical (línea de tiempo de experiencia). */
export function Stepper({ steps, current, orientation = "horizontal", label = "Progreso", className }: {
  steps: Step[]; current: number; orientation?: "horizontal" | "vertical"; label?: string; className?: string;
}) {
  const vertical = orientation === "vertical";
  return (
    <ol className={cn(vertical ? "space-y-0" : "flex items-start gap-2", className)} aria-label={label}>
      {steps.map((s, i) => {
        const state = i < current ? "done" : i === current ? "current" : "todo";
        return (
          <li key={s.title + i} className={cn("relative flex gap-4", vertical ? "pb-10 last:pb-0" : "flex-1 flex-col items-center gap-2 text-center")}
              aria-current={state === "current" ? "step" : undefined}>
            {vertical && i < steps.length - 1 && <span aria-hidden="true" className="absolute top-9 left-[15px] h-[calc(100%-2.25rem)] w-px bg-line" />}
            {!vertical && i < steps.length - 1 && <span aria-hidden="true" className={cn("absolute top-4 left-[calc(50%+22px)] h-px w-[calc(100%-44px)]", state === "done" ? "bg-primary" : "bg-line")} />}
            <span className={cn(
              "relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border font-mono text-xs font-bold",
              state === "done" && "border-primary bg-primary text-primary-fg",
              state === "current" && "border-primary bg-surface text-primary ring-4 ring-primary/15",
              state === "todo" && "border-line bg-surface text-muted",
            )}>
              {state === "done" ? <Check className="h-4 w-4" aria-hidden="true" /> : i + 1}
            </span>
            <div className={cn(vertical ? "pt-0.5" : "")}>
              {s.meta && <p className="font-mono text-xs text-muted">{s.meta}</p>}
              <p className={cn("font-semibold", vertical ? "text-base" : "text-xs", state === "todo" && !vertical && "text-muted")}>{s.title}</p>
              {s.description && <p className={cn("text-muted", vertical ? "mt-1.5 max-w-prose text-sm leading-relaxed" : "text-xs")}>{s.description}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
