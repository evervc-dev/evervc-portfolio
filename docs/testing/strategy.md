# Estrategia de pruebas

> Principio: **probar contra lo real donde es barato** (Postgres + pgvector en contenedor) y **falsificar solo lo
> que cuesta dinero o red** (Gemini).

```mermaid
flowchart TB
  E2E["E2E · Playwright (desktop + móvil) · humo HTTP"] --- INT
  INT["Integración · Testcontainers pgvector:pg18 · IA falsa · flujo completo por HTTP"] --- ARQ
  ARQ["Arquitectura · Spring Modulith verify()"] --- UNIT
  UNIT["Unitarias · JUnit 5 / Vitest · lógica pura"]
```

## Inventario

### API (`apps/api`) — `./mvnw verify`

| Nivel | Clase | Cubre |
|---|---|---|
| Arquitectura | `ModularityTest` | Sin ciclos ni accesos a internos; genera diagramas |
| Unit | `TextUtilsTest` | Slugs (acentos, símbolos, ≤ 120), tiempo de lectura |
| Unit | `SecurityUtilsTest` | AES-GCM (IV aleatorio, manipulación detectada), hash de visitante diario, IP de Cloudflare |
| Unit | `JwtAndTotpTest` | Ida y vuelta de sesión, challenge ≠ sesión, expiración a 5 min, tokens basura, TOTP |
| Unit | `PostLifecycleTest` | `publishedAt` en la 1.ª publicación, tiempo de lectura al editar |
| Unit | `AutoExcerptTest` | Resumen automático sin restos de Markdown, corte en palabra |
| Unit | `GeminiTranslatorTest` | La traducción no altera código, enlaces ni marcadores, y descarta respuestas dañadas o cortadas |
| Unit | `FileSniffingTest` | Tipo real por *magic bytes* aunque el cliente mienta |
| Integración | `ApiFlowIT` (9 pasos ordenados) | Login 2FA y cookie · anti-CSRF · publicar → indexar · vistas/reacciones idempotentes · chat SSE + 429 · dashboard · despublicar borra embeddings · portafolio localizado |

**Infra de pruebas** (`src/test/java/.../support`): `@IntegrationTest` (meta-anotación), `PostgresContainerConfig`
(`@ServiceConnection`, contenedor reutilizado), `FakeAiConfig` (embeddings deterministas por hash de palabras + chat de eco).

Surefire ejecuta `*Test`; Failsafe ejecuta `*IT` en `verify`. Requiere Docker.

### Web (`apps/web`)

| Comando | Qué |
|---|---|
| `npm run lint` | ESLint (config Next + reglas de React Compiler) |
| `npm run typecheck` | `tsc --noEmit` estricto (`noUncheckedIndexedAccess`) |
| `npm test` | Vitest + jsdom: `sse.test.ts` (parser SSE), `format.test.ts` (TOC), `commands.test.ts` (terminal), `avatar-stack.test.tsx` |
| `npm run build` | Compila y prerenderiza; falla ante errores de tipos o de rutas |
| `npm run e2e` | Playwright contra un entorno levantado (`tests/e2e`) |

### Prueba E2E manual reproducible (local)

1. `docker compose -f infra/docker-compose.dev.yml up -d`
2. API: `./mvnw spring-boot:run` con las variables de `docs/operations/environment.md#local`
3. Web: `npm run build && npm start`
4. Login en `/admin/login` (enrola TOTP), crear y publicar un artículo con un bloque `mermaid` y uno `java`
5. Esperado: aparece en `/es/blog` **sin reiniciar la web** (revalidación), con diagrama y resaltado; el dashboard
   cuenta 1 publicado.

Resultado al cerrar 0.1.0: ✅ todos los pasos (revalidación incluida tras forzar HTTP/1.1, ver ADR-0006).

## Política

- Un bug corregido llega con el test que lo habría detectado (p. ej. `AutoExcerptTest` nació de un resumen con
  espacios sueltos visto en la prueba E2E).
- Los tests citan el ID del requisito cuando no es obvio por el nombre.
- CI bloquea el merge si falla cualquier nivel ([workflows](../workflow/gitflow.md#cicd)).

## Resultados actuales

| Suite | Resultado |
|---|---|
| API unit + arquitectura | 24 tests ✅ |
| API integración | 9 tests ✅ |
| Web unit | 10 tests ✅ |
| Web E2E (Playwright, desktop + móvil) | 9 ✅ · 3 omitidos por plataforma |
| Web lint / typecheck / build | ✅ |
