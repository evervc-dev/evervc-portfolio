"use client";
import { usePathname, useRouter } from "@/i18n/navigation";
import { localizedPath } from "@/i18n/localized-path";
import type { Locale } from "@/i18n/routing";

/** Cambia de idioma sin salir de la página equivalente. */
export function useSwitchLocale() {
  const router = useRouter();
  const pathname = usePathname();
  return (next: Locale) => {
    const alternate = document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${next}"]`)?.href;
    router.replace(localizedPath(pathname, alternate), { locale: next });
  };
}
