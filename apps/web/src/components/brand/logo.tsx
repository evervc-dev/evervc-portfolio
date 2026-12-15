import { cn } from "@/lib/cn";

/**
 * Logo "Prompt" [Λ_: la consola de siempre, con el prompt ">" girado hasta ser el pico Λ
 * (una V invertida, guiño a Arch Linux) y el cursor "_".
 */
export function LogoMark({ className, title = "evervc.dev" }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("h-8 w-8 text-primary", className)} role={title ? "img" : undefined}
         aria-label={title || undefined} aria-hidden={title ? undefined : true}>
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 10 H8 V54 H15" strokeWidth="5" />
        <path d="M19 44 L31 18 L43 44" strokeWidth="7" />
        <path d="M46 52 H58" strokeWidth="6" className="text-glow" stroke="currentColor" />
      </g>
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="h-7 w-7" title="" />
      <span className="font-mono text-[17px] font-medium tracking-tight">
        evervc<span className="text-primary">.dev</span>
      </span>
    </span>
  );
}
