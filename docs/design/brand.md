# Diseño y marca

## Logo "Prompt" `[Λ_`

| Oscuro | Claro | Icono de app | Avatar de redes |
|---|---|---|---|
| ![](logo/mark-dark.svg) | ![](logo/mark-light.svg) | ![](logo/app-icon.svg) | ![](logo/avatar-social.svg) |

**Concepto:** la consola de siempre (`[>_`, el logo original) con el prompt `>` girado hasta ser el pico **Λ**:
una V invertida —tus iniciales ya contienen la montaña— y un guiño a Arch Linux, sin usar su logo (marca registrada).
El cursor `_` es el único punto que brilla (menta en oscuro).

- Wordmark: `evervc` en JetBrains Mono + `.dev` en teal. Al ser mono, el punto ocupa una celda entera: es intencional.
- Área de respeto: ¼ del lado del monograma. Tamaño mínimo: 16 px (favicon con fondo Ink).
- Al ser de trazo, se ve mejor a 24 px o más; por debajo usa `app-icon.svg` (trazos más gruesos).
- Propuestas y descartes: https://claude.ai/artifact/2UpNSTcyx8Z2tkWxsCLp1W

## Color "Mist"

Sale de la imagen original de marca (turquesa con brillo menta sobre carbón verdoso).

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `chrome` | `#eef4f3` | `#070c0c` | Header, footer y barra del admin: la capa más profunda (como GitHub) |
| `bg` | `#ffffff` | `#111414` | Contenido — 60 %: carbón casi neutro, el color lo pone el teal |
| `surface` / `surface-2` | `#f7f8f8` / `#f0f3f3` | `#171b1b` / `#1e2323` | Tarjetas, hover |
| `line` | `#d9dfde` | `#2b3231` | Bordes; el header siempre lleva uno para separarse del contenido |
| `fg` / `muted` | `#111414` / `#4d5756` | `#e8eeed` / `#9ba6a4` | Texto — 30 % |
| `primary` | `#0f7d71` (Deep teal) | `#1fc9b5` (Teal) | **≤ 10 %**: un CTA por vista, enlaces, foco |
| `glow` | `#0f7d71` | `#a6f6e6` (Mint) | Un único punto por vista: el cursor |

Contraste AA calculado (WCAG 2.x): `muted` ≥ 6.3:1 en todas las capas; `primary` sobre `bg` 5.0:1 (claro) / 8.9:1 (oscuro) y 4.5:1 sobre `chrome` claro; texto de botón primario 5.0:1 (claro) / 8.9:1 (oscuro).
Tema oscuro por defecto. Todos los tokens en `apps/web/src/app/globals.css`: **ningún color se escribe a mano en un componente**.

## Movimiento

Pocas animaciones y todas con propósito; `prefers-reduced-motion` las desactiva.

| Clase | Qué hace | Dónde |
|---|---|---|
| `.hero-in` | Entrada escalonada (90 ms) de insignia, titular, bio y acciones | Hero |
| `.aurora` | Luz teal ancha que "cae" desde el header y oscila lento (18 s): profundidad sin silueta reconocible (una mancha redonda se leía como un círculo) | Hero |
| `.reveal` | Aparece y sube 24 px al entrar en pantalla (CSS *scroll-driven*, sin JS; sin soporte se ve estático) | Encabezados de sección, tarjetas, grupos del stack, contacto |
| `.lift` | La tarjeta sube 4 px, el borde toma el teal y proyecta una sombra suave | Tarjetas de proyecto y blog |
| `.cursor` | El `_` del logo parpadea | Final del titular |
| Efecto de temporada | Nieve u otras partículas detrás del contenido, opcional ([guía](seasonal-effects.md)) | Todo el sitio salvo artículos |

## Stack: `stack.json` + íconos

- El stack se muestra como un archivo `stack.json` (claves en teal, cadenas en `fg`, puntuación en `muted`) con botón de copiar.
- Al lado, un muro de íconos de [simple-icons](https://simpleicons.org) (CC0), cada uno con su color de marca; los colores casi negros (Next.js, JWT…) usan `fg` para verse en oscuro. El nombre aparece al pasar el cursor o con foco de teclado.
- El ícono se deduce del nombre (`lib/tech-icons.ts`, con alias como Java → OpenJDK); el campo **Icono** del panel acepta un slug de simpleicons.org para forzarlo. Sin coincidencia se usa un ícono genérico de la categoría.

## Tipografía (máx. 2 familias)
- **Space Grotesk** — interfaz y titulares (tracking ajustado en display).
- **JetBrains Mono** — código, *eyebrows*, metadatos, terminal.

## Espacio y rejilla
- Rejilla `.container-grid`: **4 columnas** (móvil) · **8** (tablet) · **12** (escritorio), máx. 1 200 px.
- Secciones con `py-24 md:py-32`: espacio en blanco generoso, una idea por sección, numeradas (`01 · PROYECTOS`).
- Radios consistentes: `sm 8` (controles pequeños) · `md 12` (botones, inputs, menús) · `lg 16` (tarjetas, modales).

## Principios

Las reglas completas (foco, 60-30-10, escala tipográfica, checklist) están en la skill del proyecto
[`.claude/skills/ui-ux-guidelines`](../../.claude/skills/ui-ux-guidelines/SKILL.md).

1. **Un foco y un CTA primario** por vista; lo demás es *ghost*, enlace o se va a ⌘K.
2. **Fotos con overlay oscuro** (degradado a `bg`) para que el texto siempre sea legible.
3. **Contenido primero, carga después**: skeletons con la forma real, nunca spinners a pantalla completa.
4. **Teclado como ciudadano de primera**: ⌘K, `` ` `` terminal, Esc cierra, flechas en segmented.
5. **Movimiento con propósito** y respetando `prefers-reduced-motion`.

## Componentes (`apps/web/src/components/ui`)

| Componente | Dónde se usa |
|---|---|
| **Button** (primary · secondary · ghost · danger; sm/md/lg/icon) | Todo el sitio; `buttonStyles()` para enlaces con forma de botón |
| **Segmented control** | Filtro de tags (escritorio), periodos del dashboard, pestañas del admin |
| **Toggle** | Vista previa del editor, "destacado" en proyectos |
| **Stepper** | Trayectoria profesional, login en dos pasos |
| **Avatar stack** | Disponible en `components/ui`; retirado de las tarjetas de proyecto (las iniciales no se leían) |
| **Empty state** | Secciones sin datos (con acción útil: "Preguntar a la IA") |
| **FAB** | Asistente IA flotante |
| **Badge** | Estado de proyecto, tags, estados editoriales |
| **Tooltip** | Iconos sin texto |
| **Modal** (`<dialog>` nativo) | Confirmaciones, formularios del admin |
| **Toast** (sonner) | Confirmaciones y errores |
| **Skeleton** | `loading.tsx` de cada ruta y paneles del admin |
| **Menu** | Kebab ⋮ (acciones de fila), meatballs ⋯ (compartir), doner (tags en móvil) |
| **Bento** | Accesos rápidos (IA, buscar, terminal, contacto, RSS, código) dentro del menú móvil |
| Hamburguesa | Navegación móvil a pantalla completa |
