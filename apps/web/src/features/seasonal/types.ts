/** Una partícula. El motor la mueve; el efecto solo la dibuja. */
export interface Particle { x: number; y: number; size: number; speed: number; alpha: number; angle: number; spin: number; phase: number }

export type Range = readonly [min: number, max: number];

/** Un efecto de temporada. Para crear otro: docs/design/seasonal-effects.md */
export interface SeasonalEffect {
  /** Identificador guardado en los ajustes: minúsculas, números y guiones. No lo cambies después de publicarlo. */
  id: string;
  /** Nombre en el panel. */
  label: string;
  /** Fechas "MM-DD" del modo automático, ambas incluidas. Puede cruzar el año (12-01 → 01-06). */
  from: string;
  to: string;
  /** Partículas en una pantalla de 1440×900; se ajusta al tamaño real. Menos es más: 40–80. */
  amount: number;
  /** Tamaño en píxeles. */
  size: Range;
  /** Píxeles por segundo hacia abajo. Negativo = sube (globos, burbujas). */
  speed: Range;
  /** Vaivén horizontal en píxeles. */
  sway: number;
  /** Giro máximo en radianes por segundo (0 = no gira y se dibuja siempre derecho). */
  spin: number;
  /** Opacidad. */
  alpha: Range;
  /** Dibuja UNA partícula centrada en (0, 0); posición, giro y opacidad ya están aplicados. */
  draw: (ctx: CanvasRenderingContext2D, p: Particle, dark: boolean) => void;
}
