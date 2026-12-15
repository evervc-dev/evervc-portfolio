# ADR-0011 · Traducción en pausa: el sitio se publica solo en español

**Estado:** Aceptado · 2026-12 · Pone en pausa (sin revertir) [ADR-0008](0008-bilingual-content.md)

## Contexto
Mantener cada artículo y cada texto en dos idiomas duplica el trabajo editorial: hay que escribir, revisar y
publicar dos versiones. Para el tráfico actual del portafolio, ese costo supera el valor que aporta la versión en inglés.

## Decisión
- Un único interruptor de compilación, `NEXT_PUBLIC_I18N_ENABLED` (por defecto `false`), definido en `i18n/routing.ts`.
- Con la traducción en pausa:
  - se publica solo `/es/*`;
  - `/en/*` redirige con **307** (temporal) a `/es`; los artículos en inglés van a `/es/blog` porque su slug es distinto;
  - no se detecta el idioma del navegador, no se emite `hreflang` y el sitemap lista solo español;
  - se ocultan el selector de idioma (header, menú móvil, ⌘K y `lang` en la terminal), el enlace a la traducción de
    cada artículo y, en el panel, el selector de idioma, la traducción con IA y "Crear versión EN".
- **No se borra nada**: mensajes `en.json`, rutas `[locale]`, `translationKey` en la API y el endpoint de traducción
  siguen intactos.

## Consecuencias
- ✅ Un solo idioma que escribir y revisar.
- ✅ Reactivar el inglés es cambiar una variable y recompilar; la redirección es 307 para no "quemar" las URLs `/en`
  en buscadores.
- ⚠️ Los artículos ya publicados en inglés dejan de ser accesibles mientras dure la pausa.
- ⚠️ Los textos nuevos de la interfaz deben seguir agregándose a `en.json` para que reactivar no deje huecos;
  `next-intl` avisa en desarrollo de las claves que falten.
