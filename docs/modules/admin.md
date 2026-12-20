# Panel de administración (`/admin`)

Vive en la misma app Next.js pero con **layout raíz propio** (`app/admin/layout.tsx`): sin i18n, `noindex`, y todo
se renderiza en cliente contra la API con la cookie de sesión. Si una llamada devuelve 401, vuelve al login.

## Pantallas

| Ruta | Contenido | Componentes del sistema |
|---|---|---|
| `/admin/login` | Contraseña → TOTP; en el primer acceso muestra el **QR** y el secreto para enrolar | Stepper, toast |
| `/admin` | Dashboard: KPIs, preguntas por día, top artículos, preguntas frecuentes y **sin respuesta**, accesos, botón *Reindexar IA* | Segmented (7/30/90 d), skeleton, empty state, badge |
| `/admin/posts` | Listado con filtro por estado y acciones (editar, publicar, archivar, traducir, borrar) | Segmented, menú kebab ⋮, modal de confirmación |
| `/admin/posts/[id]` · `/new` · `?from=` | **Editor dividido** Markdown / vista previa con el mismo render que el sitio público; copiloto IA lateral | Split view, toggle, tooltips |
| `/admin/portfolio` | Perfil, proyectos, skills, experiencia, certificaciones (pestañas) con CRUD declarativo | Segmented, modal, kebab |

## Requisitos

| ID | Requisito | Verificado por |
|---|---|---|
| ADM-FR-01 | Arrastrar una imagen en el editor la sube a MinIO e inserta `![](url)` en el cursor | `post-editor.tsx` (`onDrop`) · `MEDIA-*` |
| ADM-FR-02 | Copiloto: **SEO** (excerpt + meta), **Etiquetas** (tags y títulos alternativos; cada tag sugerido se añade con un clic), **Revisar**, **Traducir** ES↔EN preservando el código | `AI-FR-08..10` |
| ADM-FR-03 | "Traducir al inglés" desde el listado abre un borrador en inglés ya traducido con IA y el mismo `translationKey` (`?from=id`); si la versión existe, la abre | `ADR-0008` |
| ADM-FR-04 | Cambios de estado con transición validada; borrar pide confirmación en modal | `BLOG-FR-01` |
| ADM-FR-05 | Aviso al salir con cambios sin guardar | `beforeunload` |
| ADM-NFR-01 | Toda mutación envía `X-Evervc-Admin: 1` y `credentials: include` | `admin-api.ts` |
| ADM-NFR-02 | El panel no se indexa ni se cachea | `robots: noindex`, render cliente |
