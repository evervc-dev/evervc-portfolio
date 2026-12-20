"use client";
import { useEffect, useRef } from "react";
import type { Particle, Range, SeasonalEffect } from "./types";

const between = ([min, max]: Range) => min + Math.random() * (max - min);
const REFERENCE_AREA = 1440 * 900;

/** Motor: mueve las partículas y llama a effect.draw. Va detrás del contenido y no recibe clics. */
export default function SeasonalCanvas({ effect }: { effect: SeasonalEffect }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let w = 0, h = 0, frame = 0, last = performance.now();
    let particles: Particle[] = [];
    // Margen para que entren y salgan sin aparecer de golpe
    const m = effect.size[1] * 3;
    const spawn = (): Particle => {
      const k = Math.random(); // las grandes caen más rápido: parecen más cerca
      const lerp = ([a, b]: Range) => a + k * (b - a);
      return { x: Math.random() * w, y: Math.random() * h, size: lerp(effect.size), speed: lerp(effect.speed), alpha: between(effect.alpha),
        angle: effect.spin ? Math.random() * Math.PI * 2 : 0, spin: (Math.random() * 2 - 1) * effect.spin, phase: Math.random() * Math.PI * 2 };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const [pw, ph] = [w, h];
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Se recolocan en proporción: en móvil la barra del navegador cambia el alto al hacer scroll
      if (pw && ph) for (const p of particles) { p.x *= w / pw; p.y *= h / ph; }
      const n = Math.max(12, Math.round(effect.amount * Math.min(1.3, (w * h) / REFERENCE_AREA)));
      particles = particles.slice(0, n);
      while (particles.length < n) particles.push(spawn());
    };

    const tick = (now: number) => {
      // Con la pestaña oculta el navegador no llama a tick; al volver, dt se limita para que no den un salto
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dark = document.documentElement.classList.contains("dark");
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.y += p.speed * dt;
        p.angle += p.spin * dt;
        if (p.y > h + m) { p.y = -m; p.x = Math.random() * w; }
        else if (p.y < -m) { p.y = h + m; p.x = Math.random() * w; }
        ctx.save();
        ctx.translate(p.x + Math.sin(now / 1800 + p.phase) * effect.sway, p.y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = p.alpha;
        effect.draw(ctx, p, dark);
        ctx.restore();
      }
      frame = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", resize); };
  }, [effect]);

  return <canvas ref={ref} aria-hidden="true" data-seasonal={effect.id} className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}
