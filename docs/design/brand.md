# Diseño y marca

## Logo "Stack"

| Claro | Oscuro | Icono de app | Avatar de redes |
|---|---|---|---|
| ![](logo/mark-light.svg) | ![](logo/mark-dark.svg) | ![](logo/app-icon.svg) | ![](logo/avatar-social.svg) |

**Concepto:** la **E** son tres capas apiladas — *frontend · API · datos* — y la **V** es el despliegue que las lleva
a producción. Es el perfil de Ever en un símbolo: backend y cloud.

- Wordmark: `EVERVC` en Space Grotesk Bold, tracking 0.06 em, + `/dev` en JetBrains Mono color primario.
- Área de respeto: ¼ del lado del monograma. Tamaño mínimo: 16 px (favicon).
- No: rotar, cambiar el orden de los tonos de las capas, contornear, poner sobre fotos sin overlay oscuro.
- Versiones exportables en [`logo/`](logo) (SVG). `avatar-social.svg` (400×400) es para GitHub/LinkedIn.

## Color

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `brand-50/100/300/500/600/900` | `#eef3ff` `#c9d8ff` `#8fb0ff` `#5b8cff` `#2f5bea` `#0a1024` | | Escala de marca |
| `bg` | `#f7f9fd` | `#070b16` | Fondo de página |
| `surface` / `surface-2` | `#ffffff` / `#eef2fa` | `#0c1222` / `#121a30` | Tarjetas / hover |
| `line` | `#dfe5f1` | `#1c2745` | Bordes |
| `fg` / `muted` | `#0a1024` / `#4f5a74` | `#e8ecf6` / `#98a3bf` | Texto |
| `primary` | `#2f5bea` | `#5b8cff` | **Un** CTA por vista, enlaces, foco |
| `success` / `warning` / `danger` | `#0f8a5f` / `#a15c00` / — | `#34d399` / `#fbbf24` / `#f87171` | Estados (UP/DEGRADED/DOWN, toasts) |

Todos los tokens viven en `apps/web/src/app/globals.css` (`@theme` de Tailwind v4). **Ningún color se escribe a mano
en un componente.**

## Tipografía (máx. 2 familias)
- **Space Grotesk** — interfaz y titulares (tracking ajustado en display).
- **JetBrains Mono** — código, *eyebrows*, metadatos, terminal.

## Espacio y rejilla
- Rejilla `.container-grid`: **4 columnas** (móvil) · **8** (tablet) · **12** (escritorio), máx. 1 200 px.
- Secciones con `py-24 md:py-32`: espacio en blanco generoso, una idea por sección, numeradas (`01 · PROYECTOS`).
- Radios consistentes: `sm 8` (controles pequeños) · `md 14` (botones, inputs, menús) · `lg 20` (tarjetas, modales).

## Principios
1. **Un CTA primario** por vista; lo demás es *ghost* o secundario.
2. **Fotos con overlay oscuro** (degradado a `bg`) para que el texto siempre sea legible.
3. **Contenido primero, carga después**: skeletons con la forma real, nunca spinners a pantalla completa.
4. **Teclado como ciudadano de primera**: ⌘K, `` ` `` terminal, Esc cierra, flechas en segmented.
5. **Movimiento con propósito** y respetando `prefers-reduced-motion`.

## Componentes (`apps/web/src/components/ui`)

| Componente | Dónde se usa |
|---|---|
| **Button** (primary · secondary · ghost · danger; sm/md/lg/icon) | Todo el sitio; `buttonStyles()` para enlaces con forma de botón |
| **Split button** | Hero: "Descargar CV" + menú (ES / EN / ver online) |
| **Segmented control** | Filtro de stack, filtro de tags (escritorio), periodos del dashboard, pestañas del admin |
| **Toggle** | Vista previa del editor, "destacado" en proyectos |
| **Stepper** | Trayectoria profesional, login en dos pasos |
| **Avatar stack** | Tecnologías de cada proyecto (`+N`) |
| **Empty state** | Secciones sin datos (con acción útil: "Preguntar a la IA") |
| **FAB** | Asistente IA flotante |
| **Badge** | Estado de proyecto, tags, estados editoriales |
| **Tooltip** | Iconos sin texto |
| **Modal** (`<dialog>` nativo) | Confirmaciones, formularios del admin |
| **Toast** (sonner) | Confirmaciones y errores |
| **Skeleton** | `loading.tsx` de cada ruta y paneles del admin |
| **Menu** | Kebab ⋮ (acciones de fila), meatballs ⋯ (compartir), doner (tags en móvil) |
| **Bento menu** ⊞ | Accesos rápidos del header |
| Hamburguesa | Navegación móvil a pantalla completa |
