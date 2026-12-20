import type { SeasonalEffect } from "../types";

/** Nieve: puntos suaves y, en los copos grandes, un cristal de seis puntas. */
export const snow: SeasonalEffect = {
  id: "snow",
  label: "Nieve",
  from: "12-01",
  to: "01-06",
  amount: 70,
  size: [1.2, 5],
  speed: [18, 46],
  sway: 18,
  spin: 0.5,
  alpha: [0.35, 0.8],
  draw(ctx, p, dark) {
    // Sobre blanco, un copo blanco no se vería: en claro es gris azulado
    ctx.fillStyle = ctx.strokeStyle = dark ? "#e8f4f2" : "#8fa9b3";
    if (p.size < 3.6) {
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 1.6, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const r = p.size * 1.5;
    ctx.lineWidth = 1;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.moveTo(0, 0);
      ctx.lineTo(0, r);
      ctx.moveTo(0, r * 0.6);
      ctx.lineTo(r * 0.25, r * 0.85);
      ctx.moveTo(0, r * 0.6);
      ctx.lineTo(-r * 0.25, r * 0.85);
    }
    ctx.stroke();
  },
};
