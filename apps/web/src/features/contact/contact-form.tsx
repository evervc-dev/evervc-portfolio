"use client";
import { CheckCircle2, Send } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { env } from "@/lib/env";
import { getTurnstileToken } from "@/lib/turnstile";
import { describedBy, Honeypot, isEmail, localizeErrors, postPublic, PublicField } from "./public-form";

const REASONS = ["JOB", "FREELANCE", "COLLAB", "OTHER"] as const;
type Form = { name: string; email: string; reason: (typeof REASONS)[number]; message: string; website: string };
const EMPTY: Form = { name: "", email: "", reason: "JOB", message: "", website: "" };

/** Formulario de contacto: llega a la bandeja del panel. Validación en el navegador + Turnstile + límites en la API. */
export function ContactForm() {
  const t = useTranslations("contactForm");
  const locale = useLocale();
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ name: string; email: string } | null>(null);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: "" })); };

  const check = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = t("errors.required");
    if (!form.email.trim()) e.email = t("errors.required"); else if (!isEmail(form.email)) e.email = t("errors.email");
    if (form.message.trim().length < 10) e.message = form.message.trim() ? t("errors.short") : t("errors.required");
    return e;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e = check();
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) { document.getElementById(`cf-${first}`)?.focus(); return; }
    setBusy(true);
    try {
      const r = await postPublic(`${env.publicApiUrl}/api/v1/public/contact`, { ...form, locale }, await getTurnstileToken());
      if (r.ok) { setSent({ name: form.name.trim().split(/\s+/)[0]!, email: form.email.trim() }); setForm(EMPTY); return; }
      setErrors(r.status === 422 ? localizeErrors(r.errors, locale, (k) => (t.has(`errors.${k}`) ? t(`errors.${k}`) : null)) : { _: r.status === 429 ? t("errors.rateLimited") : t("errors.generic") });
    } catch {
      setErrors({ _: t("errors.generic") });
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div role="status" className="flex flex-col items-start gap-4 rounded-[var(--radius-lg)] border border-line bg-surface p-6 md:p-8">
        <CheckCircle2 className="h-8 w-8 text-success" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-xl font-semibold">{t("sentTitle")}</p>
          <p className="text-muted">{t("sentBody", sent)}</p>
        </div>
        <Button variant="ghost" onClick={() => setSent(null)}>{t("another")}</Button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} aria-labelledby="cf-title" className="relative space-y-5 rounded-[var(--radius-lg)] border border-line bg-surface p-6 md:p-8">
      <h3 id="cf-title" className="text-lg font-semibold">{t("title")}</h3>
      <div className="grid gap-5 sm:grid-cols-2">
        <PublicField id="cf-name" label={t("name")} error={errors.name}>
          <input {...describedBy("cf-name", errors.name)} className="input" autoComplete="name" maxLength={120} value={form.name} onChange={(e) => set("name", e.target.value)} />
        </PublicField>
        <PublicField id="cf-email" label={t("email")} error={errors.email}>
          <input {...describedBy("cf-email", errors.email)} type="email" inputMode="email" className="input" autoComplete="email" maxLength={254} value={form.email} onChange={(e) => set("email", e.target.value)} />
        </PublicField>
      </div>
      <PublicField id="cf-reason" label={t("reason")} error={errors.reason}>
        <select {...describedBy("cf-reason", errors.reason)} className="input" value={form.reason} onChange={(e) => set("reason", e.target.value as Form["reason"])}>
          {REASONS.map((r) => <option key={r} value={r}>{t(`reasons.${r}`)}</option>)}
        </select>
      </PublicField>
      <PublicField id="cf-message" label={t("message")} error={errors.message}>
        <textarea {...describedBy("cf-message", errors.message)} className="input min-h-36" rows={5} maxLength={4000} placeholder={t("messagePlaceholder")}
          value={form.message} onChange={(e) => set("message", e.target.value)} />
      </PublicField>
      <Honeypot value={form.website} onChange={(v) => set("website", v)} />
      {errors._ && <p role="alert" className="text-sm text-danger">{errors._}</p>}
      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* En otra pestaña: el mensaje a medio escribir no se pierde */}
        <p className="text-xs text-muted sm:max-w-xs">{t.rich("privacy", { link: (c) => <a href={`/${locale}/privacy`} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-fg">{c}</a> })}</p>
        <Button type="submit" variant="primary" size="lg" disabled={busy} className="shrink-0">
          <Send className="h-4 w-4" aria-hidden="true" />{busy ? t("sending") : t("send")}
        </Button>
      </div>
    </form>
  );
}
