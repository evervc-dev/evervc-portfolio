import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({ icon, title, body, action, className }: { icon: ReactNode; title: string; body?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("card flex flex-col items-center gap-4 border-dashed px-6 py-14 text-center", className)}>
      <div className="grid h-14 w-14 place-items-center rounded-[var(--radius-md)] bg-surface-2 text-primary" aria-hidden="true">
        {icon}
      </div>
      <div className="space-y-1.5">
        <h3 className="text-lg font-semibold">{title}</h3>
        {body && <p className="mx-auto max-w-md text-sm text-muted">{body}</p>}
      </div>
      {action}
    </div>
  );
}
