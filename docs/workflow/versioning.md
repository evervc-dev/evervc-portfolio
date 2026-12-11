# Versionado

**SemVer `X.Y.Z`** independiente por aplicación ([ADR-0010](../architecture/adr/0010-monorepo.md)).

| Parte | Sube cuando… | Ejemplo |
|---|---|---|
| **X** mayor | Rompe un contrato: endpoint eliminado o con otra forma, migración no compatible, variable obligatoria nueva | `1.0.0 → 2.0.0` |
| **Y** menor | Funcionalidad nueva compatible | `0.1.0 → 0.2.0` |
| **Z** parche | Corrección sin cambios de contrato | `0.2.0 → 0.2.1` |

Mientras `X = 0` el proyecto está en desarrollo inicial: una `Y` puede incluir cambios incompatibles, anotados en el CHANGELOG.

## Fuente de verdad

| App | Versión en | Tag de Git | Imagen |
|---|---|---|---|
| API | `apps/api/pom.xml` `<version>` | `api-vX.Y.Z` | `ghcr.io/evervc-dev/devfolio-api:X.Y.Z`, `:X.Y`, `:latest` |
| Web | `apps/web/package.json` `version` | `web-vX.Y.Z` | `ghcr.io/evervc-dev/devfolio-web:X.Y.Z`, `:X.Y`, `:latest` |

El pipeline **falla** si la versión no es `X.Y.Z` o si el tag no coincide con el archivo. Cada imagen lleva además
`:sha-<commit>` y la etiqueta OCI `org.opencontainers.image.version`. La versión de la web se muestra en el footer.

Nada de `-SNAPSHOT`, `-beta` ni sufijos: lo que está en `develop` se identifica por `:develop` y `:sha-…`.

## CHANGELOG

[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) en la raíz, con secciones por app
(`### API`, `### Web`) dentro de cada versión. Se actualiza en la rama `release/*`.
