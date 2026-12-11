/** Variables públicas (navegador) y de servidor, con valores por defecto para desarrollo. */
export const env = {
  publicApiUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080",
  internalApiUrl: process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "",
};
