import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

/** Next 16 "proxy" (antes middleware): negocia el idioma y redirige / → /es o /en. */
export default createMiddleware(routing);

export const config = {
  matcher: ["/((?!api|admin|_next|_vercel|.*\\..*).*)"],
};
