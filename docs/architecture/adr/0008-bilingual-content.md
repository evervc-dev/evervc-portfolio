# ADR-0008 · Contenido bilingüe

**Estado:** Aceptado · 2026-12 · En pausa desde [ADR-0011](0011-pause-translation.md)

## Decisión
- **Interfaz**: `next-intl`, rutas `/es/...` y `/en/...` siempre con prefijo, `hreflang` en cada página.
- **Artículos**: una fila por idioma (`locale`, `slug` propio) unidas por `translationKey`. Así cada traducción tiene
  su propio SEO, su slug natural y su estado de publicación.
- **Portafolio**: campos traducibles como mapas JSONB `{"es": "...", "en": "..."}` con *fallback* al español.
- **Copiloto**: traduce ES↔EN protegiendo los bloques de código (se sustituyen por marcadores `⟦CODE_n⟧` y se
  restauran tras la traducción; test `CopilotMaskingTest`).

## Consecuencias
- ✅ SEO correcto en ambos idiomas; traducir es opcional por artículo.
- ⚠️ Las reacciones y vistas cuentan por artículo-idioma, no por pareja.
