"use client";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { buttonStyles, type ButtonVariant } from "./button";
import { Menu, type MenuItem } from "./menu";

/** Acción principal + alternativas (p. ej. CV en español / en inglés). */
export function SplitButton({ label, href, icon, items, variant = "secondary", menuLabel }: {
  label: string; href: string; icon?: React.ReactNode; items: MenuItem[]; variant?: ButtonVariant; menuLabel: string;
}) {
  return (
    <div className="inline-flex">
      <a href={href} className={cn(buttonStyles({ variant }), "rounded-r-none")} download>
        {icon}{label}
      </a>
      <Menu label={menuLabel} items={items} trigger={(p) => (
        <button type="button" {...p} aria-label={menuLabel} className={cn(buttonStyles({ variant, size: "icon" }), "w-10 rounded-l-none border-l-0")}>
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </button>
      )} />
    </div>
  );
}
