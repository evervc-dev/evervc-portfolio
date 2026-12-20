"use client";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import type { ReactNode } from "react";
import { UiProvider } from "./ui-store";

export function Providers({ children, ai }: { children: ReactNode; ai: boolean }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
      <UiProvider ai={ai}>
        {children}
        <Toaster position="bottom-left" toastOptions={{ className: "!rounded-[14px] !border-line !bg-surface !text-fg" }} />
      </UiProvider>
    </ThemeProvider>
  );
}
