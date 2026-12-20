import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing, i18nEnabled } from "@/i18n/routing";
import { api } from "@/lib/api";
import { DEFAULT_SOURCE_URL, hasAi } from "@/lib/site";
import { env } from "@/lib/env";
import { nameParts } from "@/lib/names";
import { Providers } from "@/components/layout/providers";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { ChatWidget } from "@/features/chat/chat-widget";
import { BackToTop } from "@/components/layout/back-to-top";
import { CommandPalette } from "@/features/command/command-palette";
import { Seasonal } from "@/features/seasonal/seasonal";
import { Terminal } from "@/features/terminal/terminal";
import "../globals.css";

const sans = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", display: "swap" });

export const viewport: Viewport = {
  // Android: el teclado reduce el viewport (100dvh), así el chat y la terminal quedan por encima del teclado
  interactiveWidget: "resizes-content",
  themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#070c0c" }, { media: "(prefers-color-scheme: light)", color: "#eef4f3" }],
};

/**
 * Nada se prerenderiza en el build: la imagen se construye en CI sin API, y las páginas quedarían vacías en caché.
 * Cada página se genera en su primera visita (ya con la API disponible) y se cachea con ISR como antes.
 */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const [t, data, site] = await Promise.all([getTranslations({ locale, namespace: "meta" }), api.portfolio(locale), api.site(locale)]);
  const p = data?.profile;
  // Título y descripción: los de Ajustes del sitio; si no, del perfil (nombre + puesto); los mensajes son el respaldo.
  const title = site?.seoTitle || (p?.fullName ? `${nameParts(p.fullName).short}${p.role ? ` · ${p.role}` : ""}` : t("title"));
  const description = site?.seoDescription || p?.bio || t(hasAi(site) ? "description" : "descriptionNoAi");
  const siteName = site?.siteName || "evervc.dev";
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: title, template: `%s · ${p?.fullName ? nameParts(p.fullName).short : siteName}` },
    description,
    authors: p?.fullName ? [{ name: p.fullName, url: env.siteUrl }] : undefined,
    alternates: { canonical: `/${locale}`, ...(i18nEnabled && { languages: { es: "/es", en: "/en", "x-default": "/es" } }) },
    openGraph: { type: "website", siteName, locale: locale === "en" ? "en_US" : "es_ES", title, description, url: `/${locale}` },
    twitter: { card: "summary_large_image" },
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const site = await api.site(locale);
  return (
    <html lang={locale} suppressHydrationWarning className={`${sans.variable} ${mono.variable}`}>
      <body>
        <NextIntlClientProvider>
          <Providers ai={hasAi(site)}>
            <Seasonal setting={site?.seasonalEffect} />
            <Header sourceUrl={site?.sourceUrl || DEFAULT_SOURCE_URL} />
            <main id="main" tabIndex={-1} className="outline-none">{children}</main>
            <Footer />
            <BackToTop />
            <ChatWidget />
            <CommandPalette />
            <Terminal />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
