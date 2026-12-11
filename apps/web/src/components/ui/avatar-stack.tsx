import { cn } from "@/lib/cn";
import { Tooltip } from "./tooltip";

/** Pila de "avatares" (iniciales) — la usamos para el stack de cada proyecto. */
export function AvatarStack({ items, max = 4, className }: { items: string[]; max?: number; className?: string }) {
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  return (
    <div className={cn("flex items-center -space-x-2", className)}>
      {shown.map((name) => (
        <Tooltip key={name} content={name}>
          <span tabIndex={0} className="grid h-8 w-8 place-items-center rounded-full border-2 border-surface bg-surface-2 font-mono text-[10px] font-bold uppercase text-fg">
            {initials(name)}
          </span>
        </Tooltip>
      ))}
      {rest > 0 && (
        <Tooltip content={items.slice(max).join(", ")}>
          <span tabIndex={0} className="grid h-8 w-8 place-items-center rounded-full border-2 border-surface bg-primary font-mono text-[10px] font-bold text-primary-fg">
            +{rest}
          </span>
        </Tooltip>
      )}
    </div>
  );
}

export function initials(name: string) {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/);
  if (words.length > 1) return (words[0]![0]! + words[1]![0]!).toUpperCase();
  return (words[0] ?? "?").slice(0, 2).toUpperCase();
}
