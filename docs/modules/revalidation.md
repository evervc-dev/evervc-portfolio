# Módulo `revalidation`

Puente entre los eventos de dominio y la caché de Next.js ([ADR-0006](../architecture/adr/0006-on-demand-isr.md)).

| Evento | Tags invalidados |
|---|---|
| `PostPublished` / `PostUnpublished` | `posts`, `post:{locale}:{slug}` |
| `ProjectPublished` / `ProjectUnpublished` | `portfolio`, `project:{slug}` |
| `PortfolioChanged` | `portfolio` |

## Requisitos
| ID | Requisito | Verificado por |
|---|---|---|
| REV-FR-01 | Tras publicar, la página pública refleja el cambio sin rebuild | E2E local (publicar → `/es/blog` muestra el artículo) |
| REV-NFR-01 | El webhook se autentica con `Authorization: Bearer $WEB_REVALIDATE_SECRET`, comparado en tiempo constante | `api/revalidate/route.ts` |
| REV-NFR-02 | Un fallo del webhook **no** afecta la publicación: se registra un WARN y la web se pone al día en ≤ 5 min (revalidación periódica) | `RevalidationListener` |
| REV-NFR-03 | HTTP/1.1 forzado, timeout de conexión 3 s | `RevalidationListener` |

Sin `WEB_REVALIDATE_URL` el módulo no hace nada (útil en tests y en local sin web).
