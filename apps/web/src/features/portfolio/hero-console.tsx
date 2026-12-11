/** Ventana de consola decorativa: cuenta la arquitectura del sitio en 6 líneas (CSS puro, sin JS). */
export function HeroConsole({ version }: { version: string }) {
  const lines: [string, string][] = [
    ["$", "git push origin main"],
    ["✓", "ci · tests passed · modulith verify"],
    ["✓", `ghcr.io/evervc-dev/devfolio-api:${version}`],
    ["✓", "coolify · zero-downtime deploy"],
    ["→", "api.evervc.dev /actuator/health  UP"],
    ["→", "rag · pgvector · 768 dims  ready"],
  ];
  return (
    <div className="card relative overflow-hidden font-mono text-[13px] shadow-[0_40px_80px_-40px_color-mix(in_oklab,var(--primary)_45%,transparent)]" aria-hidden="true">
      <div className="flex items-center gap-1.5 border-b border-line px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-line" /><span className="h-2.5 w-2.5 rounded-full bg-line" /><span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="ml-3 text-xs text-muted">deploy.log</span>
      </div>
      <div className="space-y-2 p-5">
        {lines.map(([mark, text], i) => (
          <p key={i} className="animate-fade-up truncate" style={{ animationDelay: `${300 + i * 260}ms` }}>
            <span className={mark === "✓" ? "text-success" : "text-primary"}>{mark}</span> <span className="text-fg/90">{text}</span>
          </p>
        ))}
        <p className="animate-fade-up" style={{ animationDelay: "1900ms" }}>
          <span className="text-primary">$</span> <span className="inline-block h-4 w-2 translate-y-0.5 animate-blink bg-primary" />
        </p>
      </div>
    </div>
  );
}
