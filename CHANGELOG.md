# Changelog

Formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) · versiones [SemVer](docs/workflow/versioning.md) por app.

## [Sin publicar]

## [0.4.2] · 2026-12-20 (web 0.4.2)

### Corregido
- **Formularios del panel que no se cerraban:** si el sitio se actualizaba con un formulario abierto, al guardar se quedaba en pantalla y no se podía salir, aunque los cambios sí se guardaban. Cerrar ya no depende del servidor.
- **CV:** los dos apartados para subirlo indican su idioma.

## [0.4.1] · 2026-12-20 (web 0.4.1 · api 0.4.1)

### Corregido
- **Diagramas de los artículos:** se deformaban para quien tiene activado «reducir movimiento».
- **Editor de artículos:** salir por el menú, con «Volver» o con «Atrás» pide confirmación si hay cambios sin guardar.
- **Ayudas del panel:** decían que algunos datos (ubicación y tecnologías de una experiencia, botón «Escríbeme»…) se veían en la web y no era así.
- **Primeras subidas en una instalación nueva:** varias a la vez podían fallar al crear el almacén.

## [0.4.0] · 2026-12-20 (web 0.4.0 · api 0.4.0)

### Añadido
- **`AI_ENABLED`**: con `false`, la API funciona sin IA y sin clave de Gemini. La web deja de ofrecer el chat y de mencionarlo en sus textos por defecto y en el aviso de privacidad, sin recompilar. Las traducciones hechas se conservan y el inglés nuevo se escribe en *Panel › Inglés*, también el de las recomendaciones.
- **Original en español** junto al editor al trabajar un artículo en inglés, con o sin IA.
- El índice del asistente se reconstruye solo al arrancar si está vacío.

### Corregido
- `AI_CHAT_PROVIDER=none` no bastaba para apagar la IA: la API no arrancaba sin la clave.

## [0.3.1] · 2026-12-19 (web 0.3.1)

### Corregido
- **Selector de idioma:** muestra «ES | EN» con el idioma actual resaltado. Antes enseñaba solo el idioma de destino y parecía al revés.
- **Panel › Inglés:** «Traducir pendientes» y «Volver a traducir» mostraban un error de JSON aunque la traducción sí se había puesto en marcha.

## [0.3.0] · 2026-12-19 (web 0.3.0 · api 0.3.0)

### Añadido
- **Inglés generado con IA:** se escribe solo en español y la API traduce al guardar los textos publicados del portafolio y de Ajustes. En **Panel › Inglés** se revisa, se corrige o se vuelve a traducir. Si el español cambia, se traduce de nuevo; mientras tanto se muestra el español. Migración `V16`.
- **Artículos:** «Traducir al inglés» abre un borrador ya traducido (título, resumen, descripción y texto). La lista avisa si el español cambió después.
- El modo terminal, los mensajes de error y los textos para lectores de pantalla también están en inglés, y las etiquetas de un artículo se traducen con él.
- Las recomendaciones en inglés indican que están traducidas, y su texto no se puede reescribir.
- **Efecto de temporada** (*Panel › Ajustes › Portada*): nieve detrás del contenido, fija o automática del 1 de diciembre al 6 de enero. El visitante puede pausarla desde el pie, y no aparece con «reducir movimiento» ni en los artículos. Guía para crear otros en `docs/design/seasonal-effects.md`.

### Cambiado
- Los formularios del panel piden los textos solo en español, también con el inglés activo. El CV sí admite un archivo por idioma.
- El selector de idioma lleva a la versión traducida del artículo o, si no existe, al listado del blog (antes daba 404).
- El aviso de privacidad y el consentimiento de las recomendaciones mencionan la traducción.

### Corregido
- La traducción de artículos largos se cortaba por el límite de respuesta de la IA.

### Eliminado
- `skills.level` (migración `V15`), sin uso desde la 0.2.0. Ya no se puede volver a la 0.1.x.

### Migraciones
- `V15` (elimina `skills.level`) y `V16` (traducciones). Se aplican solas al arrancar la API.

## [0.2.0] · 2026-12-18 (web 0.2.0 · api 0.2.0)

### Añadido
- **Formulario de contacto** en la sección Contacto (nombre, correo, motivo y mensaje), con verificación anti-bots (Turnstile), campo trampa y límite de 3 mensajes por hora por visitante. No guarda la IP y los mensajes se borran solos al cumplir un año.
- **Recomendaciones:** nueva sección en la portada y pestaña en el panel.
  - **Invitaciones privadas:** en *Bandeja › Recomendaciones › Nueva invitación* se genera un enlace de un solo uso que caduca a los 30 días. La persona escribe su recomendación en `/recommend/…` con consentimiento explícito. Llega «Por revisar» y solo se publica al aprobarla. Ni el nombre ni el texto del autor se pueden editar.
  - También se pueden seguir agregando a mano.
- **Panel › Bandeja:** mensajes de contacto (leído/no leído, responder por correo, eliminar), recomendaciones por revisar e invitaciones. El menú muestra un contador de pendientes.
- **Panel › Ajustes del sitio:** textos y orden/visibilidad de las secciones de la portada, insignia de disponibilidad, textos de contacto, título y descripción para buscadores, frase y enlace del pie, tono e indicaciones extra del asistente IA, y aviso de privacidad. Lo que se deja vacío usa el texto por defecto.
- **Aviso de privacidad** en `/privacy`, enlazado desde el pie y los formularios. Explica qué datos se guardan, para qué y cuánto tiempo, incluido el uso de cookies: no hay cookies de seguimiento, así que no hace falta banner.
- **Datos para reclutadores:** tipo de experiencia (prácticas, freelance, académica, voluntariado), formación, idiomas y, en cada proyecto, tu rol, tamaño del equipo, periodo, estado y la sección «Mi aporte».
- **Asistente IA:** conoce todo el perfil (Sobre mí, trayectoria, formación, certificaciones, stack y recomendaciones visibles), no solo proyectos y artículos. Nombre, puesto y correo salen del perfil. Solo vuelve a calcular los embeddings de lo que cambió.
- **Seguridad:** cabecera HSTS en la web y la API, y una Content-Security-Policy de la web en modo *report-only*: avisa en la consola, sin bloquear todavía.

### Cambiado
- **Formularios del panel:** los largos (proyecto, experiencia, recomendación, perfil, ajustes) se abren a pantalla completa con secciones. En escritorio tienen un índice lateral; en móvil van por pasos con una barra de progreso. Avisan si hay cambios sin guardar al cerrar, con Esc o con «Atrás», y piden confirmación al cerrar sesión.
- **Tarjetas de proyecto:** el título va debajo de la portada (antes se perdía sobre la imagen en móvil) y todas tienen el mismo tamaño.
- **Espaciado uniforme** entre el título de cada sección y su contenido, y menos hueco entre el inicio y «Sobre mí» en móvil.
- **Campos del panel alineados:** la ayuda va debajo del campo, así dos campos de la misma fila empiezan a la misma altura.
- La web ya no pone la cookie de idioma `NEXT_LOCALE` mientras haya un solo idioma.
- CI: inicio de sesión opcional en Docker Hub y caché de la descarga de Maven, para evitar los fallos por límite de descargas (429).

### Eliminado
- `projects.repo_url`, sin uso desde la 0.1.9 (migración `V12`). `skills.level` deja de usarse y se eliminará más adelante.

### Migraciones
- `V12` (datos para reclutadores y recomendaciones), `V13` (ajustes del sitio) y `V14` (mensajes de contacto e invitaciones). Se aplican solas al arrancar la API.

## [0.1.9] · 2026-12-18 (web 0.1.9 · api 0.1.6)

### Añadido
- **Panel › Archivos:** biblioteca de todo lo subido a MinIO (vista previa, carpeta, tamaño, fecha) con el total ocupado. Cada archivo indica si se usa y dónde («Proyecto «x» · portada», «Perfil · CV»…), buscando su clave en todas las columnas de texto de las tablas de contenido. Se pueden borrar los no usados, de uno en uno o todos a la vez.
- API: `GET /api/v1/admin/media` y `POST /api/v1/admin/media/delete`. El borrado se vuelve a comprobar en el servidor: salta lo que esté en uso, lo subido hace menos de 24 h (puede estar en un formulario sin guardar) y las claves inválidas, y devuelve el motivo.

### Corregido
- **Encabezado de los proyectos ilegible:** la portada se usaba como fondo del título, el resumen y «Volver a proyectos»; con capturas de una web (llenas de texto) parecía texto sobre texto. Ahora el encabezado va sobre el fondo normal y las imágenes debajo.

- **Menús con enlaces:** pueden abrirse en otra pestaña y ya no chocan si dos opciones se llaman igual.

### Añadido (proyectos)
- **Galería de imágenes:** además de la portada, hasta 12 imágenes con pie opcional, ordenables en el panel. En la web: con una imagen, enmarcada como ventana del navegador; con varias, mosaico (una grande y hasta cuatro pequeñas, «+N» si hay más; en móvil la grande con el contador). Cualquier imagen abre un visor que pasa a la siguiente con flechas, ← → o deslizando.
- **Varios repositorios con nombre** (p. ej. «Repositorio Backend», «Repositorio Frontend», «Documentación»), hasta 6, siempre con el icono de GitHub. Con uno, el botón lleva su nombre (o «Código»); con varios, un botón «Repositorios» despliega la lista, que también aparece en la tarjeta lateral. La tarjeta del proyecto enlaza al primero.
- Migración `V11`: columnas `repositories` y `gallery`; el `repo_url` existente pasa a `repositories`. `repo_url` queda sin uso (se conserva para poder volver atrás) y se eliminará más adelante.

### Eliminado
- `DELETE /api/v1/admin/media?key=`: borraba sin comprobar si el archivo se usaba (el panel no lo llamaba).

## [0.1.8] · 2026-12-18 (web 0.1.8 · api 0.1.5)

### Añadido
- **ID de la credencial en las certificaciones:** campo opcional en el panel (migración `V10`). En el sitio se muestra junto a «Ver credencial» con un botón para copiarlo, para los emisores cuyo enlace lleva a una página donde hay que escribir el ID.

### Corregido
- **Menú de acciones (⋮) cortado en la última fila:** los menús desplegables se abren hacia arriba cuando no caben debajo, en todo el panel y el sitio.

## [0.1.7] · 2026-12-16 (web 0.1.7 · api 0.1.4)

### Corregido
- **Enlaces a secciones desde otras páginas:** «Sobre mí» y «Contacto» desde el blog dejaban la portada arriba (`/es#about`). Next intentaba el salto mientras se veía el `loading.tsx`; ahora se repite cuando la página ya cargó.
- **«Sobre mí» en escritorio:** la foto era más baja que el texto. Ahora tiene tamaño fijo (4 de 12 columnas, 4:5) y se centra en vertical respecto al texto, sin estirarse aunque el texto crezca.
- **Avisos ocultos tras los modales del panel:** el `<dialog>` nativo está en la *top layer* y tapaba los avisos; con un modal abierto los avisos se pintan dentro de él.
- **Campos numéricos del panel:** se pueden vaciar (antes quedaba un 0 imborrable y salía «01»), no aceptan negativos, signos ni decimales y respetan su rango (nivel 1–5).
- **Errores del panel sin explicación:** la API respondía «Internal Server Error» (falta de un dato obligatorio en la base de datos) o «Bad Request» (fecha o número con formato inválido) sin decir qué campo fallaba.

### Añadido
- API: validación con mensajes en español en todos los formularios del panel (portafolio y blog); errores 422 por campo, 400 que nombra el campo con formato inválido y 409 para datos duplicados.
- Panel: campos obligatorios marcados con `*`, validación antes de enviar con las mismas reglas que la API, error bajo cada campo (y foco en el primero), contadores de caracteres e indicaciones en los campos complejos (slug, Markdown, stack, healthcheck, estado, icono, SEO, portada). La portada de un proyecto se puede subir como archivo.

### Cambiado
- Ahora son obligatorios: resumen del proyecto, rol de la experiencia, nombre y titular del perfil.

## [0.1.6] · 2026-12-16 (web 0.1.6 · api 0.1.3)

### Corregido
- **Portada en móvil:** el espacio entre secciones era demasiado alto y empujaba la siguiente sección muy abajo; ahora es más compacto en pantallas pequeñas (sin cambios en tablet y escritorio).
- **Botones del hero en móvil:** «Pregúntale a mi IA» saltaba de fila y quedaba desplazado a la derecha respecto a «Ver proyectos»; en pantallas pequeñas ahora se apilan a lo ancho y quedan alineados.

### Cambiado
- Web: ESLint 10, lucide-react 1.91, @hookform/resolvers 7.0.16, jsdom 31.2 (tests).
- API: Maven 3.10.3 en el wrapper; `mvnw.cmd` con finales de línea normalizados.
- CI: acciones de GitHub actualizadas (checkout 7, setup-node 7, setup-java 6, docker/* nuevas versiones); Dependabot mensual y agrupado; las reglas de Gitflow admiten sus ramas.
- Infra: `docker-compose.prod.yml` refleja el stack real de Coolify 4.7 (sin puertos publicados); guía de despliegue y runbook actualizados.

## [0.1.5] · 2026-12-16 (web)

### Corregido
- **El blog daba error 500 (`DYNAMIC_SERVER_USAGE`).** Regresión de 0.1.4: al no prerenderizar en el build, Next intentaba cachear `/blog` como estática, pero la página lee `?tag=` y `?page=`. Ahora se renderiza en cada petición (`dynamic = "force-dynamic"`); las lecturas a la API siguen cacheadas.
- **El chat con IA no respondía en producción.** El widget de Turnstile se creaba con `size: "invisible"` (valor no válido) dentro de un contenedor con `display: none`, así que nunca entregaba el token y la API respondía «Falta la verificación anti-bots». Ahora usa `appearance: "interaction-only"` en un contenedor visible: no se ve nada salvo que Cloudflare pida marcar la casilla.
- **Chat en móvil:** con el teclado abierto el panel quedaba debajo del teclado y al desplazar se movía la página de fondo. El viewport usa `interactive-widget=resizes-content` (el teclado reduce el área disponible) y el chat bloquea el scroll del fondo en pantallas pequeñas.
- **Terminal en móvil:** la salida de `help` y `ls projects` se alineaba con espacios y se desordenaba al partirse; ahora son filas de dos columnas que, en pantallas estrechas, ponen la descripción debajo del comando.

### CI
- El deploy a Coolify usa `POST` (Coolify 4.7 responde 405 a `GET` en `/api/v1/deploy`). Ya estaba en `develop` (#18); se incluye aquí para que el tag despliegue solo.

## [0.1.4] · 2026-12-16 (web)

### Corregido
- **Páginas vacías o desactualizadas en producción.** La imagen se construye en el CI sin API, y Next.js prerenderizaba ahí todas las páginas: `/projects` (y el resto) quedaban en caché sin contenido hasta que la caché vencía. Ahora nada se prerenderiza en el build: cada página se genera en su primera visita, ya con la API, y se cachea igual que antes (ISR). El `sitemap.xml` también se genera al pedirlo.
- **Los cambios del panel tardaban una visita en verse.** El aviso de la API (`/api/revalidate`) marcaba la caché como antigua (`"max"`), y el primer visitante aún recibía la versión anterior. Ahora la descarta al momento (`expire: 0`).

## [0.1.3] · 2026-12-15 (web)

### Corregido
- La imagen Docker de la web no se construía en el CI: las variables `NEXT_PUBLIC_*` del repositorio aún no existen, llegaban vacías al build y anulaban los valores por defecto (`new URL("")`). El Dockerfile usa el respaldo también con valores vacíos y `env.ts` usa `||` en lugar de `??`.
- Los jobs de deploy (API y Web) fallaban antes de empezar al heredar `working-directory: apps/…` sin haber descargado el código; ahora se omiten con un aviso si Coolify no está configurado, como estaba previsto.

## [0.1.2] · 2026-12-15

### Agregado
- Categorías del stack editables desde el panel (nombre y orden): son las claves de `stack.json` en la portada. Una categoría con tecnologías no se puede borrar hasta mover sus tecnologías.
- Imágenes del blog a pantalla completa: clic en una imagen del artículo o en la portada abre un visor sin recortes (Esc, botón o clic fuera para cerrar). Las imágenes del artículo tienen marco uniforme (centradas, alto máximo) y el texto alternativo como pie de foto.
- Editor: vista previa de la portada que avisa si la URL no es una imagen.

### Diseño
- Muro de íconos del stack más compacto (6 por fila) para que no baje más que el archivo `stack.json`.

### API
- **Artículos con relacionados daban 404.** El detalle leía las etiquetas de los artículos relacionados fuera de la transacción (`LazyInitializationException`); solo pasaba con dos o más artículos que comparten etiqueta. Prueba de regresión en `ApiFlowIT`.
- Un error interno ya no llega al cliente como 401: Spring Security deja pasar el despacho a `/error`, así que se ve como 500.
- Migración **V9**: tabla `skill_categories`; `skills.category` (enum fijo) pasa a `category_id`. Las categorías existentes se conservan. Endpoints `/api/v1/admin/portfolio/skill-categories`.

### Corregido (Web)
- Modales del panel con doble scroll: los inputs ocultos de subida estiraban el diálogo y se podía bajar hasta perder de vista campos y botones. Ahora hay un solo scroll, con encabezado y botones siempre visibles.
- Portadas e imágenes de otros dominios rompían la página («hostname is not configured»). Ahora se muestran sin pasar por el optimizador (que sigue limitado al almacenamiento propio para evitar SSRF); una URL que no es imagen muestra un aviso en lugar del ícono roto.
- Panel: el campo de lista (Tecnologías, Stack) borraba la coma al escribirla y juntaba todo en un solo valor.
- Trayectoria y certificaciones: una fecha del día 1 se mostraba con el mes anterior (zona horaria UTC−6). Una fecha del 1 de enero se muestra solo con el año, para cuando solo se conoce el año.

## [0.1.1] · 2026-12-15

### Cambiado
- Traducción **en pausa**: el sitio se publica solo en español. Se ocultan el selector de idioma (header, menú móvil, ⌘K, `lang` en la terminal), `hreflang` y la traducción con IA del panel; `/en/*` redirige (307) a `/es`. Todo el código bilingüe se conserva y `NEXT_PUBLIC_I18N_ENABLED=true` lo reactiva.

### Agregado
- Sección **Sobre mí** (`#about`): foto, saludo, puesto y ubicación, historia en párrafos, datos destacados, descarga del CV y redes.
- Identidad en el hero: foto, nombre completo y puesto junto a la insignia de disponibilidad.
- Todo el perfil se edita desde el panel: nombre, puesto, titular, bio, *Sobre mí*, datos destacados (`valor | etiqueta`), ubicación, correo, **foto y CV con subida de archivo** (vista previa, reemplazar, quitar) y **redes** (LinkedIn, GitHub, X, YouTube, Instagram, Facebook).
- Vista previa al compartir: imagen OG de la portada (foto, nombre, puesto, titular) y de cada proyecto; la del blog muestra el autor. Título y descripción del sitio salen del perfil; JSON-LD `Person` con `sameAs`.
- 404 con la marca (header, footer y tres salidas) para cualquier ruta desconocida, con `noindex`.
- Footer en tres columnas (marca, navegación, contacto + redes) y franja legal con el nombre completo.

### Diseño
- Navegación: Sobre mí · Proyectos · Blog · Contacto.
- La portada solo muestra secciones con contenido; la numeración de las secciones se calcula sola.
- El estado de un proyecto solo se muestra cuando está **en línea**; "Caído" o "Desconocido" ya no aparecen en público.
- `/projects` tiene su propio `h1`.
- Reacciones del blog con etiqueta visible "¿Qué te pareció?" y tooltip en cada botón (Me gusta, Me fue útil, Me voló la cabeza, compartir).
- Nueva identidad: logo **Prompt** `[Λ_` (la consola con el pico de Arch) y paleta **Mist** (teal/menta sobre carbón), en sitio, admin, favicon, imágenes OG y terminal.
- Rediseño enfocado: hero con un solo foco (titular + cursor de marca) y dos acciones; header de 7 a 4 controles; stack como lista agrupada; sin consola decorativa ni separadores; CV movido a contacto; bento dentro del menú móvil.
- Capas al estilo GitHub: header, footer y barra del admin en un tono más profundo (`chrome`) con borde fijo, y contenido un paso más claro.
- Movimiento: entrada escalonada del hero, aurora lenta detrás del titular, aparición al hacer scroll y tarjetas que se elevan al pasar el cursor (respetan `prefers-reduced-motion`).
- Contenido en carbón casi neutro (el header conserva el tono profundo de la marca); el halo del hero pasa a ser una luz ancha desde el header.
- Stack como archivo `stack.json` con resaltado y botón de copiar + muro de íconos de marca (simple-icons, CC0); el panel acepta un slug de ícono.
- Botón flotante "Volver al inicio" (aparece tras bajar una pantalla, encima del asistente).
- Skill del proyecto `ui-ux-guidelines` con las reglas de UX/UI que guían el diseño.

### Corregido (Web)
- Menú móvil: se cierra al tocar un enlace a una sección de la misma página (`/#experience`) y con Escape.
- Interruptores (switch) del panel: el círculo se salía del riel al activarse; ahora queda dentro con el mismo margen en ambos estados.
- El panel de admin ya no se ve "por un momento" sin sesión: solo se pinta con la sesión confirmada.
- Terminal en móvil (320–425 px): el `neofetch` ya no se desarma; logo e info se apilan cuando no caben lado a lado.
- Tarjetas del blog y proyectos sin separación vertical en móvil.
- Contacto a 320 px: correo, copiar y GitHub en una sola fila (etiqueta más corta: "Escríbeme").

### API
- Migración **V8**: el perfil gana `role`, `about` y `highlights` (JSONB por idioma); la vista pública entrega los destacados ya separados (máx. 6, líneas inválidas se ignoran). El resumen semilla del proyecto deja de decir "blog bilingüe".
- `APP_MFA_REQUIRED=false` permite entrar al panel solo con contraseña **en local**; la API se niega a arrancar si las cookies son `Secure` (producción).
- El resumen automático ignora las imágenes (antes colaba su texto alternativo).
- Modelo de chat por defecto `gemini-3.5-flash-lite` (`gemini-2.5-flash` ya no está disponible para cuentas nuevas).
- El arranque explica en el log por qué no crea el administrador; aviso si falta `WEB_REVALIDATE_URL`/`SECRET`.

### Web
- La revalidación de seguridad era de 1 h en portafolio y blog: ahora 5 min, como dice la documentación. Sin caché en `next dev`.
- Imágenes de MinIO local: Next 16 bloquea IPs privadas en `next/image` (SSRF); se permite solo en desarrollo.

## [0.1.0] · 2026-12-10

### API
- Monolito modular (Spring Modulith 2.2) sobre Spring Boot 4.2 / Java 25 con hilos virtuales.
- `auth`: login con contraseña + TOTP obligatorio, JWT en cookie HttpOnly/Secure/Strict, anti-CSRF, bloqueo por intentos, rate limit de login.
- `portfolio`: perfil, proyectos (con monitor de salud), skills, experiencia y certificaciones bilingües.
- `blog`: artículos ES/EN con ciclo DRAFT/PUBLISHED/ARCHIVED, tags, vistas únicas anónimas y reacciones.
- `ai`: ingesta a pgvector (768 dims), chat RAG por SSE con citas y guardarraíles, copiloto (SEO, tags, revisión, traducción).
- `media`: subida validada por firma real a MinIO.
- `analytics`: dashboard, auditoría de logins y preguntas, retención de 180 días.
- `revalidation`: ISR bajo demanda de la web por tags.

### Web
- Sitio bilingüe con Next.js 16: landing, proyectos, blog (Shiki, Mermaid, TOC, RSS, OG, JSON-LD), sitemap y robots.
- Asistente IA flotante, paleta ⌘K, modo terminal, menú bento, tema claro/oscuro.
- Panel `/admin`: login 2FA con enrolamiento por QR, dashboard, editor dividido con copiloto y drag & drop, gestión del portafolio.

### Infra
- Imágenes Docker multi-stage sin root; compose de desarrollo y producción con límites de memoria.
- CI/CD por app hacia GHCR y Coolify; reglas de Gitflow; Dependabot.
