# Módulo `blog`

Artículos técnicos bilingües con ciclo de vida editorial, etiquetas, vistas únicas anónimas y reacciones.

**Paquete:** `com.evervc.devfolio.blog` · **Eventos:** `PostPublished`, `PostUnpublished` · **Interfaz pública:** `BlogMetrics`

## Requisitos funcionales

| ID | Requisito | Verificado por |
|---|---|---|
| BLOG-FR-01 | Estados DRAFT → PUBLISHED → ARCHIVED; ARCHIVED no vuelve a PUBLISHED directamente | `PostLifecycleTest` |
| BLOG-FR-02 | `publishedAt` se fija en la **primera** publicación y no cambia al republicar | `PostLifecycleTest#firstPublicationFixesPublishedAt` |
| BLOG-FR-03 | Tiempo de lectura calculado al guardar (código cuenta doble, mínimo 1 min) | `PostLifecycleTest#readingTimeIsComputedOnEdit`, `TextUtilsTest` |
| BLOG-FR-04 | Slug automático desde el título (sin acentos, ≤ 120), único por idioma | `TextUtilsTest#slugs` |
| BLOG-FR-05 | Resumen automático si no hay *excerpt*: Markdown limpio, ≤ 180 caracteres, corte en palabra | `AutoExcerptTest` |
| BLOG-FR-06 | Listado público paginado por idioma y filtrable por tag; artículos relacionados por tags | `ApiFlowIT` paso 4 |
| BLOG-FR-07 | Un artículo y su traducción se vinculan por `translationKey` (enlace "leer en EN") | [ADR-0008](../architecture/adr/0008-bilingual-content.md) |
| BLOG-FR-08 | Vista única por visitante y día, sin cookies ni IP almacenada | `ApiFlowIT#viewsAndReactionsAreAnonymousAndIdempotent` |
| BLOG-FR-09 | Reacciones LIKE / INSIGHTFUL / MIND_BLOWN, una por tipo y visitante, alternables | `ApiFlowIT` paso 5 |
| BLOG-FR-10 | Sitemap de artículos publicados con `updatedAt` | `/posts/sitemap` + `sitemap.ts` |
| BLOG-FR-11 | Publicar/despublicar indexa/desindexa en el RAG y revalida la web | `ApiFlowIT#publishingAPostMakesItPublicAndIndexesIt`, `#unpublishingRemovesEmbeddings` |

## Requisitos no funcionales
- BLOG-NFR-01 · Sin N+1: `@EntityGraph` en listados con tags.
- BLOG-NFR-02 · El Markdown se sanitiza **en el render** (web, `rehype-sanitize`) — la API guarda el original.
- BLOG-NFR-03 · Identidad del visitante = `SHA-256(salt | día | IP | UA)`: no reversible y rota cada día (`SecurityUtilsTest#visitorHashRotatesDailyAndHidesIp`).

## API

| Método | Ruta | Notas |
|---|---|---|
| GET | `/api/v1/public/posts?locale=&tag=&page=&size=` | `PageView<PostCard>` |
| GET | `/api/v1/public/posts/tags?locale=` | Tags con artículos publicados |
| GET | `/api/v1/public/posts/sitemap` | `[{slug, locale, updatedAt}]` |
| GET | `/api/v1/public/posts/{slug}?locale=` | `PostDetail` + relacionados + traducción |
| POST | `/api/v1/public/posts/{slug}/views` | 204, idempotente por día |
| GET/POST | `/api/v1/public/posts/{slug}/reactions` | `{kind}` → conteos + las mías |
| GET | `/api/v1/admin/posts?status=` | Listado admin |
| GET/POST/PUT/DELETE | `/api/v1/admin/posts[/{id}]` | CRUD |
| POST | `/api/v1/admin/posts/{id}/status` | `{status}` (transición validada) |

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> PUBLISHED: publicar (fija publishedAt la 1.ª vez) · PostPublished
  PUBLISHED --> DRAFT: despublicar · PostUnpublished
  PUBLISHED --> ARCHIVED: archivar · PostUnpublished
  DRAFT --> ARCHIVED: archivar borrador
  ARCHIVED --> DRAFT: recuperar
```

## Datos (V4)
`posts` (`locale`, `slug` único por idioma, `translation_key`, `content_md`, `seo_*`, `cover_image_url`,
`reading_time_min`, `status`, `published_at`), `tags`, `post_tags`, `post_views (post_id, visitor_hash, day)` PK
compuesta, `post_reactions (post_id, visitor_hash, kind)`.
