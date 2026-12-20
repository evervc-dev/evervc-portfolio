/**
 * Ruta equivalente en el otro idioma. Solo los artículos cambian de dirección (cada versión tiene su slug): se usa la
 * que anuncia la propia página en <link rel="alternate" hreflang>, y si no hay traducción se va al listado del blog.
 */
export function localizedPath(pathname: string, alternate: string | null | undefined): string {
  if (!/^\/blog\/[^/]+\/?$/.test(pathname)) return pathname;
  return alternate ? new URL(alternate, "http://x").pathname.replace(/^\/(es|en)(?=\/|$)/, "") || "/" : "/blog";
}
