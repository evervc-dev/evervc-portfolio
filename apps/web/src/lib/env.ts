/**
 * Variables públicas (navegador) y de servidor, con valores por defecto para desarrollo.
 * `||` y no `??`: una variable definida pero vacía (p. ej. un build-arg sin valor) también usa el respaldo.
 */
export const env = {
  publicApiUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080",
  internalApiUrl: process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "",
};
