/**
 * Solo las imágenes de nuestro almacenamiento pasan por el optimizador de Next: abrirlo a cualquier dominio
 * convertiría el servidor en un proxy de descargas (SSRF). Las externas se muestran tal cual (las pide el navegador).
 */
const MEDIA_HOST = process.env.NEXT_PUBLIC_MEDIA_HOST ?? "media.evervc.dev";

export function isOptimizable(src: string) {
  try {
    const u = new URL(src);
    if (u.protocol === "https:" && u.hostname === MEDIA_HOST) return true;
    return process.env.NODE_ENV !== "production" && u.protocol === "http:" && u.hostname === "localhost" && u.port === "9000";
  } catch {
    return false; // rutas relativas o URLs inválidas: sin optimizar
  }
}
