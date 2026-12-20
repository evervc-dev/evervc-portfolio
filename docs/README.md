# Documentación de evervc.dev

> **Docs-as-code**: esta carpeta *es* la especificación del sistema. Vive junto al código, se revisa en los mismos PR
> y un cambio de requisito o de endpoint sin su documento actualizado no se fusiona (ver checklist del PR).

| Sección | Qué responde |
|---|---|
| [Visión y alcance](vision.md) | Qué es, para quién, qué no es |
| [Requisitos transversales](requirements/README.md) | Requisitos no funcionales, catálogo de IDs y matriz de trazabilidad |
| [Arquitectura](architecture/overview.md) | Monolito modular, C4, eventos, camino de escalado |
| [ADRs](architecture/adr/README.md) | Por qué se decidió cada cosa importante |
| **Módulos** | Requisitos, API, datos, eventos y pruebas de cada uno |
| ↳ [auth](modules/auth.md) · [portfolio](modules/portfolio.md) · [blog](modules/blog.md) · [ai](modules/ai.md) | |
| ↳ [media](modules/media.md) · [analytics](modules/analytics.md) · [revalidation](modules/revalidation.md) · [shared](modules/shared.md) · [translation](modules/translation.md) | |
| ↳ [web (Next.js)](modules/web.md) · [admin](modules/admin.md) | |
| [Estrategia de pruebas](testing/strategy.md) | Pirámide, qué se prueba dónde, cómo correrlo |
| [Diseño y marca](design/brand.md) | Logo "Prompt", paleta Mist, tipografía, componentes, principios de UX |
| [Operación](operations/deployment.md) | Despliegue en Coolify, [variables](operations/environment.md), [runbook](operations/runbook.md) |
| [Flujo de trabajo](workflow/gitflow.md) | Gitflow, [versionado SemVer](workflow/versioning.md), CI/CD |

## Convenciones

- **IDs de requisito**: `<MÓDULO>-FR-nn` (funcional) y `<MÓDULO>-NFR-nn` (no funcional). Los tests los citan en su
  `@DisplayName` o en un comentario, y la [matriz de trazabilidad](requirements/README.md#trazabilidad) los enlaza.
- **Diagramas** en Mermaid (se renderizan en GitHub). Los diagramas de módulos de Spring Modulith se regeneran con
  `./mvnw verify` en `apps/api/target/modulith-docs` y se copian a [`architecture/generated/`](architecture/generated).
- Idioma: español para documentación; código, commits y nombres técnicos en inglés.
