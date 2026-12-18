import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { InviteForm } from "@/features/contact/invite-form";

type Props = { params: Promise<{ locale: string; token: string }> };

/** Enlace privado de un solo uso: nunca se indexa ni envía el token a otros sitios (Referrer-Policy). */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "invite" });
  return { title: t("metaTitle"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function RecommendPage({ params }: Props) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  // Los datos se piden desde el navegador: la página no se cachea con el token ni con su estado (usado, caducado…)
  return (
    <section className="section">
      <div className="container-grid">
        <div className="col-span-full mx-auto w-full max-w-2xl">
          <InviteForm token={token} />
        </div>
      </div>
    </section>
  );
}
