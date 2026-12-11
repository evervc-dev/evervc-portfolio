"use client";
import { Copy, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { buttonStyles } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { useUi } from "@/components/layout/ui-store";

export function AskAiButton({ label }: { label: string }) {
  const { openChat } = useUi();
  return (
    <button type="button" onClick={() => openChat()} className={buttonStyles({ variant: "ghost", size: "lg" })}>
      <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />{label}
    </button>
  );
}

export function CopyEmailButton({ email, label, done }: { email: string; label: string; done: string }) {
  return (
    <Tooltip content={label}>
      <button type="button" aria-label={label} className={buttonStyles({ variant: "ghost", size: "icon", className: "h-13 w-13" })}
        onClick={async () => { await navigator.clipboard.writeText(email); toast.success(done); }}>
        <Copy className="h-4 w-4" aria-hidden="true" />
      </button>
    </Tooltip>
  );
}
