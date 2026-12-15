import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const mediaHost = process.env.NEXT_PUBLIC_MEDIA_HOST ?? "media.evervc.dev";
const isDev = process.env.NODE_ENV !== "production";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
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
