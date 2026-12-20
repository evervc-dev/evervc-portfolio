# Efectos de temporada

Partículas que caen (o suben) detrás del contenido: nieve en Navidad, murciélagos en Halloween… Se eligen en
*Panel › Ajustes › Portada › Efecto de temporada*: **Ninguno**, **Automático** (según la fecha del visitante) o uno fijo.

Sin librerías: un `<canvas>` propio de unas 80 líneas que solo se descarga si hay un efecto activo.

## Cómo funciona

| Archivo (`apps/web/src/features/seasonal/`) | Qué hace |
|---|---|
| `effects/*.ts` | **Un archivo por efecto**: fechas, cantidad, velocidad y cómo se dibuja una partícula |
| `effects/index.ts` | Catálogo. El panel y el modo automático salen de aquí |
| `types.ts` | Qué debe tener un efecto |
| `seasonal-canvas.tsx` | Motor: posición, vaivén, giro, tamaño de pantalla. **No hay que tocarlo** |
| `use-seasonal.ts`, `resolve.ts` | Cuándo se muestra: ajuste, fecha, pausa, movimiento reducido y página |

La API solo guarda el identificador: **un efecto nuevo no necesita cambios en la API ni migraciones**.

## Añadir un efecto, paso a paso

Ejemplo: murciélagos en Halloween.

**1.** Crea `effects/bats.ts`:

```ts
import type { SeasonalEffect } from "../types";

export const bats: SeasonalEffect = {
  id: "bats",            // se guarda en los ajustes: no lo cambies después
  label: "Murciélagos",  // nombre en el panel
  from: "10-24",         // MM-DD, incluido
  to: "10-31",
  amount: 18,            // en una pantalla de 1440×900
  size: [8, 18],         // píxeles
  speed: [-40, -20],     // negativo = sube
  sway: 60,              // vaivén horizontal
  spin: 0,               // sin giro: siempre derechos
  alpha: [0.35, 0.7],
  draw(ctx, p, dark) {
    const s = p.size;
    ctx.fillStyle = dark ? "#9b7fd1" : "#4a3a6b";
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.3);
    ctx.quadraticCurveTo(s * 0.5, -s * 0.9, s * 1.3, -s * 0.3);
    ctx.quadraticCurveTo(s * 0.8, -s * 0.2, s * 0.6, s * 0.3);
    ctx.quadraticCurveTo(s * 0.3, 0, 0, s * 0.5);
    ctx.quadraticCurveTo(-s * 0.3, 0, -s * 0.6, s * 0.3);
    ctx.quadraticCurveTo(-s * 0.8, -s * 0.2, -s * 1.3, -s * 0.3);
    ctx.quadraticCurveTo(-s * 0.5, -s * 0.9, 0, -s * 0.3);
    ctx.fill();
  },
};
```

**2.** Añádelo al catálogo en `effects/index.ts`:

```ts
export const EFFECTS: readonly SeasonalEffect[] = [snow, bats];
```

**3.** Comprueba: `npm test` valida el identificador y las fechas. En local, elígelo fijo en el panel (no hace falta esperar a
octubre) y míralo en claro, oscuro y móvil.

**4.** Publica una versión de la web.

### Cómo se dibuja
`draw` pinta **una** partícula centrada en `(0, 0)`; el motor ya aplicó posición, giro y opacidad. Usa `p.size` como medida y
`dark` para el color. Lo más rápido es un emoji:

```ts
draw(ctx, p) {
  ctx.font = `${p.size}px serif`;
  ctx.textAlign = "center";
  ctx.fillText("🍂", 0, 0);
}
```

Se ve distinto en cada sistema; para algo con tu estilo, dibuja la forma.

## Ideas

| Efecto | Fechas | Ajustes |
|---|---|---|
| Murciélagos | 24–31 oct | `amount` 18, suben con mucho vaivén |
| Pétalos de cempasúchil (Día de los Difuntos) | 1–2 nov | `amount` 40, naranja, `spin` 1 |
| Confeti azul y blanco (Independencia) | 10–15 sep | `amount` 60, rectángulos, `spin` 3 |
| Corazones | 10–14 feb | `amount` 20, suben despacio |
| Estrellas fugaces o confeti (Año Nuevo) | 31 dic–1 ene | Ponlo **antes** de la nieve: en automático gana el primero que coincide |
| Confeti por un hito propio | elección manual | p. ej. al graduarte o estrenar empleo |

## Reglas
- **Que no compita con el contenido**: pocas partículas, lentas y con opacidad baja. Si se mira antes que el titular, sobra.
- **Accesible**: no aparece con «reducir movimiento» y el pie permite pausarlo (WCAG 2.2.2 lo exige si dura más de 5 s).
- **Sin parpadeos** ni destellos: pueden provocar crisis en personas fotosensibles.
- No se muestra en artículos, invitaciones ni privacidad (`isQuietPage`): son páginas para leer o escribir.
- Motivos propios, no personajes ni logotipos de otros.
