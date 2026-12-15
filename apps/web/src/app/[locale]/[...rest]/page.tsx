import { notFound } from "next/navigation";

/** Cualquier ruta desconocida bajo /es o /en muestra el 404 de la marca (app/[locale]/not-found.tsx), no el de Next. */
export default function CatchAll() {
  notFound();
}
