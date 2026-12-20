# Arquitectura

## Decisión en una frase

**Monolito modular** (Spring Modulith) con **hexagonal pragmático** dentro de cada módulo, comunicados por **eventos de
dominio persistidos**, más un **frontend Next.js** renderizado en servidor con ISR bajo demanda.
Es la arquitectura que mejor escala *en este contexto*: un desarrollador, un servidor modesto, y la opción de extraer
servicios el día que haga falta sin reescribir nada ([ADR-0001](adr/0001-modular-monolith.md)).

## C4 · Contexto

```mermaid
flowchart LR
  V([Visitante]) -->|HTTPS| CF[Cloudflare<br/>DNS · TLS · Turnstile]
  A([Ever · admin]) -->|HTTPS + 2FA| CF
  CF -->|Tunnel| SYS[[evervc.dev]]
  SYS -->|chat + embeddings| G[Gemini API]
  SYS -->|verifica tokens| T[Cloudflare Turnstile]
  GH[GitHub Actions] -->|imágenes| GHCR[(GHCR)]
  GHCR -->|pull| SYS
```

## C4 · Contenedores

```mermaid
flowchart TB
  subgraph server[Servidor · Coolify]
    WEB[devfolio-web<br/>Next.js 16 standalone<br/>evervc.dev · ≤ 384 MB]
    API[devfolio-api<br/>Spring Boot 4 · Java 25<br/>api.evervc.dev · ≤ 768 MB]
    PG[(PostgreSQL 18<br/>+ pgvector)]
    S3[(MinIO · Chainguard<br/>media.evervc.dev)]
  end
  Browser -->|SSR/ISR| WEB
  Browser -->|fetch · SSE · cookie HttpOnly| API
  Browser -->|imágenes públicas| S3
  WEB -->|fetch con tags · red interna| API
  API -->|POST /api/revalidate · bearer| WEB
  API --> PG
  API --> S3
```

- El navegador habla **directo** con la API para lo interactivo (chat SSE, reacciones, admin): la cookie de sesión es
  `SameSite=Strict` sobre `api.evervc.dev`, el mismo sitio registrable que `evervc.dev`.
- La web consume la API por la **red interna** (`API_INTERNAL_URL`) para renderizar; cachea por *tags* y la API
  invalida exactamente lo que cambió ([ADR-0006](adr/0006-on-demand-isr.md)).

## C4 · Componentes de la API (módulos)

```mermaid
flowchart LR
  subgraph shared[shared · abierto]
    SH[AppProperties · errores · SecretCipher · VisitorHasher · Slugs · ReindexRequested]
  end
  auth --> analytics
  blog -- PostPublished / PostUnpublished --> ai
  blog -- PostPublished / PostUnpublished --> revalidation
  portfolio -- ProjectPublished / Unpublished --> ai
  portfolio -- PortfolioChanged --> revalidation
  ai -- ChatQuestionAsked --> analytics
  auth -- LoginAttempted --> analytics
  analytics -. BlogMetrics .-> blog
  media
```

Flechas continuas = **eventos** (asíncronos, después del commit, con reintento). Punteada = llamada síncrona a la
**API pública** de otro módulo (interfaz `BlogMetrics`). Ningún módulo importa clases internas de otro: lo verifica
`ModularityTest` en cada build.

| Módulo | Responsabilidad | Doc |
|---|---|---|
| `auth` | Login, TOTP, JWT en cookie, bloqueo, rate limit de login | [auth.md](../modules/auth.md) |
| `portfolio` | Perfil, proyectos (con salud en vivo), skills, experiencia, certificaciones | [portfolio.md](../modules/portfolio.md) |
| `blog` | Artículos bilingües, estados, tags, vistas y reacciones anónimas | [blog.md](../modules/blog.md) |
| `ai` | Ingesta de embeddings, chat RAG con guardarraíles, copiloto editorial | [ai.md](../modules/ai.md) |
| `translation` | Inglés generado con IA: memoria de traducción y revisión | [translation.md](../modules/translation.md) |
| `media` | Subida validada a MinIO | [media.md](../modules/media.md) |
| `analytics` | Auditoría de logins y preguntas, dashboard, retención | [analytics.md](../modules/analytics.md) |
| `revalidation` | Avisar a la web qué *tags* invalidar | [revalidation.md](../modules/revalidation.md) |
| `shared` | Kernel compartido sin lógica de negocio | [shared.md](../modules/shared.md) |

## Estructura interna de un módulo

```
blog/                      ← API pública del módulo: eventos, enums, interfaces (BlogMetrics)
├── domain/                ← entidades JPA, repositorios, reglas (Post.transitionTo)
├── application/           ← casos de uso (BlogService), transacciones, publicación de eventos
└── web/                   ← controladores REST, DTOs (records)
```

Solo el paquete raíz es visible para otros módulos. `infrastructure/` aparece donde hay un adaptador a algo externo
(`media/infrastructure/MinioMediaStorage` implementa el puerto `MediaStorage`).

## Flujo clave: publicar un artículo

```mermaid
sequenceDiagram
  autonumber
  participant Admin
  participant Blog as blog (API)
  participant DB as Postgres
  participant AI as ai.ingestion
  participant Rev as revalidation
  participant Web as Next.js
  Admin->>Blog: POST /admin/posts/{id}/status PUBLISHED
  Blog->>DB: UPDATE posts + INSERT event_publication (misma tx)
  Blog-->>Admin: 200
  par después del commit
    DB-->>AI: PostPublished
    AI->>AI: trocear (450 tokens) → Gemini embeddings (768)
    AI->>DB: DELETE + INSERT document_embeddings
  and
    DB-->>Rev: PostPublished
    Rev->>Web: POST /api/revalidate {tags:[posts, post:es:slug]}
  end
```

Si Gemini falla, la publicación queda **incompleta** en `event_publication` y se reintenta al reiniciar
(`republish-outstanding-events-on-restart`) o con *Reindexar todo* en el dashboard. El artículo ya es público: la IA
es eventual, el contenido no.

## Camino de escalado

La arquitectura está pensada para crecer **por pasos baratos**, sin big-bang:

| Señal | Paso | Coste del cambio |
|---|---|---|
| CPU de la API saturada por el chat | Subir `AI_CHAT_PER_*`, cache de respuestas frecuentes | Configuración |
| Varias réplicas de la API | Mover Bucket4j de memoria a `bucket4j-postgresql` (misma BD) | 1 bean ([ADR-0007](adr/0007-in-memory-rate-limiting.md)) |
| La ingesta compite con las peticiones | Externalizar eventos: `spring-modulith-events-amqp`/`kafka` | Dependencia + config |
| Un módulo necesita escalar solo (p. ej. `ai`) | Extraerlo a servicio: ya solo se comunica por eventos | El módulo ya es la frontera |
| Mucho tráfico de lectura | ISR ya sirve HTML cacheado; añadir réplica de lectura de Postgres | Infra |
| > 1 M de vectores | Particionar `document_embeddings` o pasar a halfvec | Migración |

## Atributos de calidad → mecanismos

| Atributo | Mecanismo |
|---|---|
| Seguridad | JWT en cookie HttpOnly/Secure/Strict + TOTP obligatorio, cabecera anti-CSRF, CORS explícito, Turnstile, rate limits, `rehype-sanitize`, sniffing de MIME, secretos TOTP cifrados AES-GCM |
| Rendimiento | ISR por tags, hilos virtuales, índice HNSW, `EntityGraph` contra N+1, imágenes AVIF/WebP |
| Disponibilidad | Healthchecks liveness/readiness, eventos persistidos, degradación: si la API cae, la web sirve lo cacheado |
| Coste | Una JVM + un Node, IA por API con topes diarios, sin Redis ni broker |
| Mantenibilidad | Módulos verificados, ADRs, docs por módulo, tests de integración con BD real |
| Privacidad | Vistas con hash diario de IP+UA (no reversible, rota cada día), retención de 180 días |

## Diagramas generados

`./mvnw verify` regenera los diagramas PlantUML de Spring Modulith (`ModularityTest.writeDocumentation`).
Se versionan en [`generated/`](generated) para que la documentación refleje el código real, no la intención.
