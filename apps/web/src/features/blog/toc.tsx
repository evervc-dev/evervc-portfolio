"use client";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/** Tabla de contenidos con resaltado de la sección visible (IntersectionObserver). */
export function Toc({ items, title }: { items: { depth: 2 | 3; text: string; id: string }[]; title: string }) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const obs = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: "-80px 0px -70% 0px" });
    items.forEach((i) => { const el = document.getElementById(i.id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [items]);
  if (items.length < 2) return null;
  return (
    <nav aria-label={title} className="space-y-3">
      <p className="eyebrow">{title}</p>
      <ul className="space-y-1 border-l border-line">
        {items.map((i) => (
          <li key={i.id}>
            <a href={`#${i.id}`} className={cn("-ml-px block border-l-2 py-1 text-sm transition-colors", i.depth === 3 ? "pl-6" : "pl-4",
              active === i.id ? "border-primary text-fg" : "border-transparent text-muted hover:text-fg")}>{i.text}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
