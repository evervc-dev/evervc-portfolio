import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Tooltip accesible sin JS: aparece con hover y con foco de teclado; el texto se anuncia vía aria-describedby. */
export function Tooltip({ content, children, side = "top", className }: { content: ReactNode; children: ReactNode; side?: "top" | "bottom"; className?: string }) {
  const id = useId();
  return (
    <span className={cn("group/tt relative inline-flex", className)} aria-describedby={id}>
      {children}
      <span
        role="tooltip"
        id={id}
        className={cn(
          "pointer-events-none absolute left-1/2 z-50 w-max max-w-64 -translate-x-1/2 rounded-[var(--radius-sm)] border border-line bg-fg px-2.5 py-1.5 text-xs text-bg opacity-0 shadow-lg transition-opacity duration-150 group-hover/tt:opacity-100 group-focus-within/tt:opacity-100",
          side === "top" ? "bottom-[calc(100%+8px)]" : "top-[calc(100%+8px)]",
        )}
      >
        {content}
      </span>
    </span>
  );
}
