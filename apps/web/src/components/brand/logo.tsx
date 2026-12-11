import { cn } from "@/lib/cn";

/** Monograma "Stack": E = tres capas (frontend · API · datos), V = despliegue. */
export function LogoMark({ className, title = "evervc.dev" }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("h-8 w-8", className)} role="img" aria-label={title}>
      <rect x="9" y="13" width="22" height="8" rx="4" className="fill-brand-600 dark:fill-brand-500" />
      <rect x="9" y="28" width="15" height="8" rx="4" className="fill-brand-500 dark:fill-brand-300" />
      <rect x="9" y="43" width="22" height="8" rx="4" className="fill-brand-300 dark:fill-brand-100" />
      <path d="M36 17 L45 47 L54 17" fill="none" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" className="stroke-brand-600 dark:stroke-brand-500" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="flex items-baseline gap-0.5">
        <span className="text-[17px] font-bold tracking-[0.06em]">EVERVC</span>
        <span className="font-mono text-xs text-primary">/dev</span>
      </span>
    </span>
  );
}
