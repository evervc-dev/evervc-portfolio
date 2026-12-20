# App `web` (Next.js)

Sitio público en `evervc.dev`: landing, proyectos, blog, chat IA, paleta ⌘K y modo terminal. Bilingüe, SSR + ISR.

**Stack:** Next.js 16 (App Router, `output: standalone`), React 19, Tailwind CSS v4, next-intl, next-themes, cmdk,
sonner, react-markdown + rehype (sanitize → mermaid → slug → pretty-code/Shiki).

## Estructura

```
src/
├── app/[locale]/        páginas públicas (landing, projects, blog, rss.xml, opengraph-image)
├── app/admin/           panel (layout raíz propio, noindex) → ver admin.md
├── app/api/revalidate/  webhook de ISR
├── components/ui/       sistema de componentes (ver design/brand.md)
├── components/layout/   header, footer, providers, toggles de tema e idioma
├── features/<feature>/  chat · command · terminal · portfolio · blog · admin   (package-by-feature también aquí)
├── i18n/ + messages/    rutas y catálogos es/en
└── lib/                 api (server-only), sse, format, tipos
```

## Requisitos funcionales

| ID | Requisito | Verificado por |
|---|---|---|
| WEB-FR-01 | Landing con un foco por sección y un solo CTA primario ("Ver proyectos"): hero (identidad + titular + bio + 2 acciones), **Sobre mí** (foto, historia, destacados, CV, redes), proyectos, stack como `stack.json` + muro de íconos, trayectoria, blog y contacto. Las secciones sin contenido no se muestran y su numeración se recalcula. Todo el texto del perfil se edita en el panel | smoke · capturas |
| WEB-FR-02 | **Traducción en pausa** (`NEXT_PUBLIC_I18N_ENABLED`): se publica solo `/es/*`, `/en/*` redirige (307) a `/es` y no se emite `hreflang`. Con el flag en `true`: rutas `/es` y `/en`, `hreflang` y detección por `Accept-Language`. El inglés lo genera la API ([translation](translation.md)) | `proxy.ts` · smoke |
| WEB-FR-03 | Tema claro/oscuro con toggle, respetando la preferencia del sistema | `theme-toggle` |
| WEB-FR-04 | Paleta **⌘K / Ctrl+K**: busca proyectos, artículos y acciones; si no hay resultado ofrece "Preguntar a la IA" | `command-palette` |
| WEB-FR-05 | **Modo terminal** (tecla `` ` `` o `~` fuera de campos de texto): `help, whoami, neofetch, ls, cat, open, stack, ask, theme, lang, contact, clear, exit` con autocompletado (Tab) e historial (↑↓) | `commands.test.ts` (5 tests) |
| WEB-FR-06 | Chat IA flotante (FAB) con streaming, fuentes como chips enlazados y errores 429 traducidos | `sse.test.ts` · `ApiFlowIT` |
| WEB-FR-07 | Blog: listado paginado, filtro por tag (segmented en escritorio, menú *doner* en móvil), TOC, tiempo de lectura, reacciones con etiqueta visible ("¿Qué te pareció?") y tooltip por botón, compartir (menú *meatballs*), relacionados | smoke · `format.test.ts` |
| WEB-FR-08 | Markdown con resaltado Shiki (tema dual), diagramas Mermaid y encabezados enlazables. Imágenes con marco uniforme, pie de foto (alt) y visor a pantalla completa; las de otros dominios se muestran sin optimizar y las rotas, con un aviso | captura del artículo E2E · `media.test.ts` |
| WEB-FR-09 | SEO: `sitemap.xml`, `robots.txt`, RSS por idioma, JSON-LD `Person` (portada) y `BlogPosting`, imágenes OG generadas para portada, proyectos y artículos (`summary_large_image`), título/descripción desde el perfil, canonical, 404 de marca con `noindex` | smoke |
| WEB-FR-10 | Estado de proyectos en vivo: en público solo se muestra "En línea" (UP); los demás estados quedan en la API | `status-badge` |
| WEB-FR-11 | Header mínimo (logo, 4 enlaces: Sobre mí · Proyectos · Blog · Contacto, ⌘K, tema; idioma solo con la traducción activa). Menús: hamburguesa con *bento* de accesos rápidos (IA, buscar, terminal, contacto, RSS, código) en móvil, *meatballs* ⋯ (compartir), *doner* (tags en móvil), *kebab* ⋮ (admin) | capturas · smoke |
| WEB-FR-12 | Aviso de privacidad en `/[locale]/privacy`: el Markdown de Ajustes del sitio (`privacyMd`, con `{name}` y `{email}`) o el aviso por defecto de `features/legal/privacy.ts`, que describe el tratamiento real (contacto 1 año sin IP, auditoría del chat 180 días, hash de visitante diario, correo de recomendaciones nunca público, sin cookies de seguimiento → sin banner). Enlazado desde el pie, la nota del formulario de contacto y el consentimiento de las invitaciones. **Si cambia el tratamiento de datos, actualizar ese texto.** | `privacy.test.ts` |

## Requisitos no funcionales

| ID | Requisito | Mecanismo |
|---|---|---|
| WEB-NFR-01 | Las páginas públicas se sirven desde caché (< 50 ms TTFB en local) | ISR por tags ([ADR-0006](../architecture/adr/0006-on-demand-isr.md)); medido: 4–7 ms |
| WEB-NFR-02 | La web no se cae si la API no responde: muestra estados vacíos | `lib/api.ts` devuelve `null` y las secciones usan `EmptyState` |
| WEB-NFR-03 | Markdown seguro: `rehype-sanitize` **antes** de cualquier otro plugin | `features/blog/markdown.tsx` |
| WEB-NFR-04 | Cabeceras de seguridad: `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY` | `next.config.ts` |
| WEB-NFR-05 | Accesibilidad: foco visible, `aria-*` en diálogos/menús, `prefers-reduced-motion`, contraste AA en ambos temas | revisión manual + Playwright (roadmap axe) |
| WEB-NFR-06 | Rejilla de 12 columnas (4 en móvil, 8 en tablet), radios 8/12/16, máx. 2 fuentes, teal ≤ 10 % de la vista | `globals.css` · skill `ui-ux-guidelines` |
| WEB-NFR-07 | Imagen Docker con usuario no root y `--max-old-space-size=256` | `Dockerfile` |

## Cachés y tags

| Fetch | Tags | Revalidación de seguridad |
|---|---|---|
| `/public/portfolio` | `portfolio` | 5 min |
| `/public/projects[/slug]` | `portfolio`, `project:{slug}` | 5 min |
| `/public/posts…` | `posts`, `post:{locale}:{slug}` | 5 min |

En `next dev` no hay caché (revalidate 0): lo guardado en el panel se ve al recargar. En producción el aviso de
la API (`WEB_REVALIDATE_URL`) actualiza en segundos y los 5 min son solo la red de seguridad.

## Variables
`NEXT_PUBLIC_API_URL`, `API_INTERNAL_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_MEDIA_HOST`,
`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `REVALIDATE_SECRET`. Las `NEXT_PUBLIC_*` se fijan **en el build** (build args del pipeline).
