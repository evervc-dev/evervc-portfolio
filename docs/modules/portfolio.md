# Módulo `portfolio`

Perfil, proyectos, skills, experiencia y certificaciones, en dos idiomas; con estado de salud en vivo de cada proyecto.

**Paquete:** `com.evervc.devfolio.portfolio` · **Eventos:** `ProjectPublished`, `ProjectUnpublished`, `PortfolioChanged`

## Requisitos funcionales

| ID | Requisito | Verificado por |
|---|---|---|
| PORT-FR-01 | El público obtiene en una llamada perfil + proyectos destacados + skills + experiencia + certificaciones, en su idioma | `ApiFlowIT#publicPortfolioIsLocalized` |
| PORT-FR-02 | Los textos traducibles se guardan como `{es, en}` y caen al español si falta el inglés | `ApiFlowIT` paso 9 |
| PORT-FR-03 | CRUD admin de proyectos, skills, experiencias y certificaciones; edición del perfil (fila única) | `resource-manager` (admin) · manual |
| PORT-FR-04 | Proyecto con estado DRAFT/PUBLISHED/ARCHIVED; solo PUBLISHED es público | `PortfolioService` |
| PORT-FR-05 | Publicar/despublicar un proyecto lo indexa/desindexa para el RAG | evento → `ai` |
| PORT-FR-06 | Si un proyecto tiene `healthUrl`, se sondea cada 5 min y se muestra UP / DEGRADED / DOWN | `ProjectHealthMonitor` · badge en la web |
| PORT-FR-08 | Datos para reclutadores (V12): tipo de experiencia, formación, idiomas del perfil, tu rol/equipo/periodo/estado/aporte en cada proyecto y recomendaciones (solo las visibles son públicas) | `ApiFlowIT#recruiterDataIsEditableAndPublic` |
| PORT-FR-07 | Cualquier cambio revalida las páginas del portafolio en la web | `PortfolioChanged` → `revalidation` |

## Requisitos no funcionales
- PORT-NFR-01 · El sondeo de salud usa timeout de 5 s, no bloquea peticiones y su estado vive en memoria (no escribe en la BD cada 5 min).
- PORT-NFR-02 · Lecturas públicas cacheadas por la web (ISR); la API no recibe tráfico por visita.

## API

| Método | Ruta | Notas |
|---|---|---|
| GET | `/api/v1/public/portfolio?locale=` | Vista completa de la landing |
| GET | `/api/v1/public/projects?locale=` | Proyectos publicados |
| GET | `/api/v1/public/projects/{slug}?locale=` | Detalle (Markdown) |
| GET | `/api/v1/public/projects/status` | `{slug: UP\|DEGRADED\|DOWN\|UNKNOWN}` |
| GET/POST/PUT/DELETE | `/api/v1/admin/portfolio/{projects\|skills\|experiences\|certifications}[/{id}]` | CRUD |
| GET/PUT | `/api/v1/admin/portfolio/profile` | Perfil (incluye `role`, `about`, `highlights`, `avatarUrl`, `cvUrls`, `socials`) |

## Datos (V3)
`profile` (id=1), `projects` (slug, `title`/`summary`/`body` JSONB, `stack` text[], urls, `featured`, `sort_order`,
`status`), `skills` (categoría, nivel 1–5), `experiences`, `certifications`. Semilla en V7 con marcadores `[EDITAR]`.

**V8 · Sobre mí.** `profile.role`, `profile.about` y `profile.highlights` (JSONB `{es,en}`). `about` separa párrafos con una
línea en blanco; `highlights` guarda una línea por dato con el formato `valor | etiqueta` y la API lo entrega como
`[{value,label}]` (máx. 6; las líneas sin `|` o con lados vacíos se ignoran). La foto y el CV se suben con
`POST /api/v1/admin/media?folder=profile|cv` y se guarda la URL resultante.

**V9 · Categorías del stack.** `skill_categories (id, name, display_order)` con nombre único sin distinguir
mayúsculas; `skills.category_id` la referencia. La vista pública entrega las skills ordenadas por categoría y luego por
skill, con el nombre de la categoría (la web lo usa como clave de `stack.json`). Borrar una categoría con skills → 409.
CRUD en `/api/v1/admin/portfolio/skill-categories`.
