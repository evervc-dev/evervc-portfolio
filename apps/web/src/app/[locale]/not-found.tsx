import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <div className="container-grid py-32">
      <div className="col-span-full flex flex-col items-center gap-6 text-center">
        <p className="font-mono text-7xl font-bold text-primary">404</p>
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <p className="text-muted">{t("body")}</p>
        <Link href="/" className={buttonStyles({ variant: "primary" })}>{t("home")}</Link>
      </div>
    </div>
  );
}
