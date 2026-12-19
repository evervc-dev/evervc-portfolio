---
name: ui-ux-guidelines
description: UX/UI rules for evervc.dev. Use BEFORE designing, restyling or reviewing any screen or component in apps/web (public site or /admin), and when the user says something "looks busy", "too much", "unfocused" or asks for a redesign.
---

# UX/UI de evervc.dev

Marca: logo **Prompt** `[Λ_` y paleta **Mist** (ver `docs/design/brand.md`). Tokens en `apps/web/src/app/globals.css`.

## 1. Un foco por vista
- Cada pantalla responde **una** pregunta. Escríbela antes de diseñar (landing: "¿quién es y qué ha construido?").
- **Un CTA primario** por vista (relleno teal). Lo demás: enlace o botón *ghost*. Nunca dos botones rellenos juntos.
- Prueba del entrecerrar los ojos: con la vista borrosa, lo primero que se ve debe ser el titular y después el CTA.

## 2. Menos elementos (Hick + carga cognitiva)
- Antes de añadir, quita. Si un elemento no ayuda a la pregunta de la vista, va a ⌘K, al menú móvil o desaparece.
- Header: logo, ≤ 3 enlaces, buscar ⌘K, tema. Idioma como texto pequeño. Herramientas secundarias (terminal, accesos rápidos) **no** en el header.
- Máx. ~7 elementos interactivos visibles sin scroll en escritorio; ≤ 4 en móvil.
- Nada de decoración que compita con el contenido (consolas falsas, badges de adorno, iconos sin función).

## 3. Color: 60-30-10
- 60 % fondo (Ink/Mist), 30 % superficies y texto, **≤ 10 % teal**. El teal marca *lo accionable o lo importante*, no adorna.
- El brillo menta solo en un punto por vista (p. ej. el cursor del logo o el foco del hero).
- Contraste: texto ≥ 4.5:1 (también los grises pequeños), elementos de UI ≥ 3:1. En claro el primario es Deep teal `#0F7D71`.

## 4. Jerarquía tipográfica
- Escala fija: 14 · 16 · 18 · 24 · 32 · 48 · 64 px. Cuerpo 16–18 px, interlineado 1.6, 60–75 caracteres por línea.
- Display en Space Grotesk; **mono (JetBrains) solo para datos, código, metadatos y la marca** — nunca párrafos.
- Un solo `h1` por página; los `eyebrow` en mono 12–13 px mayúsculas son señalización, no decoración (máx. 1 por sección).

## 5. Espacio
- Escala de 8 px. Entre secciones 96–128 px (escritorio) / 64 px (móvil). Dentro de un grupo 8–16, entre grupos 24–48.
- Proximidad (Gestalt): lo relacionado va junto; el espacio separa, no las líneas. Bordes solo donde el espacio no basta.
- Rejilla de 12 columnas; el contenido de lectura no pasa de 8 columnas.

## 6. Interacción
- Objetivos táctiles ≥ 44 px. Estados hover, focus-visible y active en todo lo pulsable.
- Movimiento 150–250 ms, solo para explicar un cambio; respetar `prefers-reduced-motion`.
- Estados vacíos con una acción útil; skeletons con la forma real; errores que digan qué hacer.

## 7. Formularios del panel
- Hasta ~8 campos: modal. Más: pantalla completa con **secciones** (`sections` en `ResourceManager`), ligada a la URL para que «Atrás» la cierre.
- Una columna de lectura; solo comparten fila los pares (`half`: inicio/fin, equipo/estado).
- Escritorio: índice lateral con errores por sección. Móvil: un paso por sección con barra tocable; al editar «Guardar» siempre visible.
- Un solo «Guardar» visible (barra inferior fija) y aviso de cambios sin guardar.

## 8. Checklist antes de entregar
1. ¿Cuál es el foco de cada vista? ¿Hay un solo CTA primario?
2. ¿Sobra algún elemento? Quítalo y mira si se echa de menos.
3. ¿Teal ≤ 10 %? ¿Contraste AA en claro y oscuro?
4. ¿Funciona a 390 px de ancho? ¿Y con teclado?
5. Mira capturas reales (claro, oscuro, móvil), no solo el código.
