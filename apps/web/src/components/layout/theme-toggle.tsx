"use client";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Tooltip } from "@/components/ui/tooltip";
import { buttonStyles } from "@/components/ui/button";

export function ThemeToggle({ label }: { label: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- evita desajuste de hidratación del icono
  useEffect(() => setMounted(true), []);
  const dark = resolvedTheme === "dark";
  return (
    <Tooltip content={label} side="bottom">
      <button type="button" aria-label={label} onClick={() => setTheme(dark ? "light" : "dark")} className={buttonStyles({ variant: "ghost", size: "icon" })}>
        {mounted && !dark ? <Moon className="h-[18px] w-[18px]" aria-hidden="true" /> : <Sun className="h-[18px] w-[18px]" aria-hidden="true" />}
      </button>
    </Tooltip>
  );
}
