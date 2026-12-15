import type { ReactNode } from "react";

/** Piezas comunes de las imágenes OpenGraph (1200×630): marco de marca, logo y colores de la paleta Mist. */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG = { chrome: "#070c0c", bg: "#111414", line: "#2b3231", fg: "#e8eeed", muted: "#9ba6a4", teal: "#1fc9b5", mint: "#a6f6e6" };

export function OgLogo({ size = 56 }: { size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <svg width={size} height={size} viewBox="0 0 64 64">
        <path d="M15 10 H8 V54 H15" fill="none" stroke={OG.teal} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M19 44 L31 18 L43 44" fill="none" stroke={OG.teal} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M46 52 H58" fill="none" stroke={OG.mint} strokeWidth="6" strokeLinecap="round" />
      </svg>
      <div style={{ display: "flex", fontSize: 30, fontFamily: "monospace", fontWeight: 600 }}>
        <span>evervc</span><span style={{ color: OG.teal }}>.dev</span>
      </div>
    </div>
  );
}

/** Fondo carbón con la misma "luz desde arriba" del hero. */
export function OgFrame({ children }: { children: ReactNode }) {
  return (
    <div style={{
      width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64,
      color: OG.fg, fontFamily: "sans-serif", background: OG.bg,
      backgroundImage: `radial-gradient(ellipse 70% 90% at 75% 0%, rgba(31,201,181,0.16), rgba(31,201,181,0) 70%)`,
      borderTop: `6px solid ${OG.teal}`,
    }}>
      {children}
    </div>
  );
}

export function OgChip({ children }: { children: ReactNode }) {
  return <span style={{ fontSize: 22, padding: "8px 18px", borderRadius: 999, border: `2px solid ${OG.line}`, color: OG.mint }}>{children}</span>;
}

/**
 * Descarga una imagen remota y la incrusta como data URL. Si falla (MinIO caído, URL rota),
 * devuelve null y la plantilla se dibuja sin foto en lugar de romper la vista previa.
 */
export async function fetchAsDataUrl(url?: string | null): Promise<string | null> {
  if (!url || !/^https?:\/\//.test(url)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(png|jpeg|webp)$/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}
