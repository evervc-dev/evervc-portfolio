import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const mediaHost = process.env.NEXT_PUBLIC_MEDIA_HOST || "media.evervc.dev";
const isDev = process.env.NODE_ENV !== "production";

const apiOrigin = new URL(process.env.NEXT_PUBLIC_API_URL || "https://api.evervc.dev").origin;
const turnstile = "https://challenges.cloudflare.com";

/**
 * Content-Security-Policy. Va en modo REPORT-ONLY: el navegador avisa en la consola de lo que bloquearía, pero no
 * bloquea nada. Cuando en producción no salgan avisos (revisa portada, blog, chat, formularios y panel), cambia
 * CSP_MODE a "enforce". 'unsafe-inline' en scripts: Next inserta scripts en línea y usar nonces obligaría a
 * renderizar todo en cada petición (sin caché); el resto de directivas sí acota mucho.
 */
const CSP_MODE = "report-only" as "report-only" | "enforce";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${turnstile}${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Portadas e imágenes de artículos pueden venir de cualquier URL https pegada en el panel
  `img-src 'self' data: blob: https:${isDev ? " http://localhost:9000" : ""}`,
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin} ${turnstile}${isDev ? " ws:" : ""}`,
  `frame-src ${turnstile}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: CSP_MODE === "enforce" ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only", value: csp },
  // HSTS: el navegador solo usará HTTPS durante un año. Sin includeSubDomains ni preload hasta comprobar
  // que TODOS los subdominios sirven HTTPS (ver docs/runbook.md). En http (local) los navegadores lo ignoran.
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]),
];

const config: NextConfig = {
  // Imagen Docker reducida: solo server.js + dependencias trazadas (sin node_modules completo).
  output: "standalone",
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: mediaHost },
      // MinIO local (infra/docker-compose.dev.yml)
      ...(isDev ? [{ protocol: "http" as const, hostname: "localhost", port: "9000" }] : []),
    ],
    // Next 16 bloquea por defecto imágenes que resuelven a IPs privadas (protección SSRF). Solo se
    // relaja en desarrollo, donde MinIO es localhost; en producción media.evervc.dev es público.
    dangerouslyAllowLocalIP: isDev,
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default withNextIntl(config);
