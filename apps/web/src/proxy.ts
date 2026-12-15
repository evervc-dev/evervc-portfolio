import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { i18nEnabled, routing } from "./i18n/routing";

const intl = createMiddleware(routing);

/**
 * Next 16 "proxy" (antes middleware): negocia el idioma y redirige / → /es.
 * Con la traducción en pausa, /en/... se redirige (307, temporal) a su equivalente en /es. Un artículo en inglés
 * tiene otro slug, así que va al listado del blog en lugar de a un 404.
 */
export default function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!i18nEnabled && (pathname === "/en" || pathname.startsWith("/en/"))) {
    const rest = pathname.slice(3);
    const target = rest.startsWith("/blog/") ? "/es/blog" : `/es${rest}`;
    return NextResponse.redirect(new URL(target, req.url), 307);
  }
  return intl(req);
}

export const config = {
  matcher: ["/((?!api|admin|_next|_vercel|.*\\..*).*)"],
};
