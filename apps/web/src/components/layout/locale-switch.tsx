"use client";
import { useLocale } from "next-intl";
import { useTransition } from "react";
import { useParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { Segmented } from "@/components/ui/segmented";

export function LocaleSwitch({ label }: { label: string }) {
  const locale = useLocale() as "es" | "en";
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [, start] = useTransition();
  return (
    <Segmented
      size="sm"
      label={label}
      value={locale}
      options={[{ value: "es", label: "ES" }, { value: "en", label: "EN" }]}
      onChange={(next) => start(() => {
        // En artículos el slug cambia por idioma: el propio artículo expone el enlace de traducción.
        // Aquí cambiamos la ruta manteniendo los parámetros.
        // @ts-expect-error -- pathname tipado laxo; next-intl acepta params dinámicos
        router.replace({ pathname, params }, { locale: next });
      })}
    />
  );
}
