# ADR-0010 · Monorepo con pipelines independientes

**Estado:** Aceptado · 2026-12

## Decisión
- Un repositorio `evervc-portfolio` con `apps/api`, `apps/web`, `docs/`, `infra/`.
- Cada app tiene **su propio pipeline** filtrado por ruta, **su propia versión SemVer** y **su propia imagen** en GHCR
  (`devfolio-api`, `devfolio-web`). Tags de release: `api-vX.Y.Z` y `web-vX.Y.Z`.

## Consecuencias
- ✅ Un PR puede cambiar contrato de API, frontend y documentación a la vez, revisado junto.
- ✅ Desplegar la web no reinicia la API y viceversa.
- ⚠️ Los contratos entre apps no se versionan por separado: los tipos de `apps/web/src/lib/types.ts` deben seguir a
  los DTOs de la API (OpenAPI disponible en `/v3/api-docs` con `OPENAPI_ENABLED=true` para comprobarlo).
