import { defineRouting } from "next-intl/routing";

/**
 * Traducción en pausa: el sitio se publica solo en español. El código bilingüe (mensajes EN, rutas /en, traducción
 * con IA en el panel) se conserva; NEXT_PUBLIC_I18N_ENABLED=true lo reactiva todo (se incrusta al compilar).
 */
export const i18nEnabled = process.env.NEXT_PUBLIC_I18N_ENABLED === "true";

export const routing = defineRouting({
  locales: ["es", "en"],
  defaultLocale: "es",
  localePrefix: "always",
  // Con la traducción en pausa no se detecta el idioma del navegador: todos llegan a /es.
  localeDetection: i18nEnabled,
  // Con un solo idioma la cookie NEXT_LOCALE no aporta nada: no se pone (el aviso de privacidad dice que no hay cookies)
  localeCookie: i18nEnabled,
});

/** Idiomas publicados ahora mismo (para rutas estáticas, sitemap y metadatos). */
export const activeLocales: readonly Locale[] = i18nEnabled ? routing.locales : ["es"];

export type Locale = (typeof routing.locales)[number];
