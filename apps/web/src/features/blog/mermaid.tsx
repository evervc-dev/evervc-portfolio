"use client";
import { useTheme } from "next-themes";
import { useEffect, useId, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

/** Diagramas Mermaid: la librería (~600 KB) se carga solo si el artículo tiene alguno. */
export function Mermaid({ chart }: { chart: string }) {
  const id = useId().replace(/:/g, "");
  const { resolvedTheme } = useTheme();
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    import("mermaid").then(async ({ default: mermaid }) => {
      mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: resolvedTheme === "dark" ? "dark" : "neutral", fontFamily: "inherit" });
      try {
        const { svg } = await mermaid.render(`m${id}`, chart);
        if (alive) setSvg(svg);
      } catch {
        if (alive) setError(true);
      }
    });
    return () => { alive = false; };
  }, [chart, id, resolvedTheme]);
  if (error) return <pre><code>{chart}</code></pre>;
  if (!svg) return <Skeleton className="my-6 h-56 w-full" />;
  // securityLevel "strict" de mermaid sanitiza el SVG generado
  return <figure className="not-prose my-8 flex justify-center overflow-x-auto rounded-[var(--radius-md)] border border-line bg-surface p-6" dangerouslySetInnerHTML={{ __html: svg }} />;
}
