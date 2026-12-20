"use client";
import { CheckCircle2, LinkIcon, Send } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { env } from "@/lib/env";
import { getTurnstileToken } from "@/lib/turnstile";
import { describedBy, Honeypot, isEmail, localizeErrors, postPublic, PublicField } from "./public-form";

const RELATIONSHIPS = ["TEACHER", "MANAGER", "COLLEAGUE", "CLASSMATE", "CLIENT", "OTHER"] as const;
type Invite = { recipientName: string; message: string | null; ownerName: string; ownerRole: string | null; expiresAt: string };
type Form = { authorName: string; authorTitle: string; authorOrg: string; relationship: string; quote: string; authorEmail: string; sourceUrl: string; consent: boolean; website: string };
const EMPTY: Form = { authorName: "", authorTitle: "", authorOrg: "", relationship: "", quote: "", authorEmail: "", sourceUrl: "", consent: false, website: "" };

/** Página de la invitación: carga el enlace, muestra el mensaje del dueño y el formulario de la recomendación. */
export function InviteForm({ token }: { token: string }) {
  const t = useTranslations("invite");
  const format = useFormatter();
  const locale = useLocale();
  const url = `${env.publicApiUrl}/api/v1/public/recommendation-invites/${encodeURIComponent(token)}`;
  const [invite, setInvite] = useState<Invite | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(url, { headers: { Accept: "application/json" } })
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!alive) return;
        if (r.ok) setInvite(data as Invite); else setProblem((locale === "es" && (data as { detail?: string }).detail) || t("errors.unavailable"));
      })
      .catch(() => alive && setProblem(t("errors.generic")));
    return () => { alive = false; };
  }, [url, t, locale]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: "" })); };

  const check = () => {
    const e: Record<string, string> = {};
    if (!form.authorName.trim()) e.authorName = t("errors.required");
    if (!form.relationship) e.relationship = t("errors.relationship");
    const q = form.quote.trim().length;
    if (q < 40 || q > 1500) e.quote = q ? t("errors.quote") : t("errors.required");
    if (!form.authorEmail.trim()) e.authorEmail = t("errors.required"); else if (!isEmail(form.authorEmail)) e.authorEmail = t("errors.email");
    if (form.sourceUrl.trim() && !/^https?:\/\/\S+$/.test(form.sourceUrl.trim())) e.sourceUrl = t("errors.url");
    if (!form.consent) e.consent = t("errors.consent");
    return e;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e = check();
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) { document.getElementById(`rf-${first}`)?.focus(); return; }
    setBusy(true);
    try {
      const r = await postPublic(url, form, await getTurnstileToken());
      if (r.ok) { setSent(true); window.scrollTo({ top: 0 }); return; }
      if (r.status === 410 || r.status === 404) { setProblem(locale === "es" && r.errors._ ? r.errors._ : t("errors.unavailable")); return; }
      setErrors(localizeErrors(r.status === 422 ? r.errors : { _: r.errors._ ?? t("errors.generic") }, locale, (k) => (t.has(`errors.${k}`) ? t(`errors.${k}`) : null)));
    } catch {
      setErrors({ _: t("errors.generic") });
    } finally {
      setBusy(false);
    }
  };

  if (problem) {
    return (
      <div role="status" className="space-y-3 rounded-[var(--radius-lg)] border border-line bg-surface p-8 text-center">
        <LinkIcon className="mx-auto h-8 w-8 text-muted" aria-hidden="true" />
        <h1 className="text-2xl font-semibold">{t("invalidTitle")}</h1>
        <p className="text-muted">{problem}</p>
      </div>
    );
  }
  if (!invite) return <div aria-busy="true" aria-label={t("loading")} className="space-y-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-24 w-full" /><Skeleton className="h-96 w-full" /></div>;

  const owner = invite.ownerName.split(/\s+/)[0] ?? invite.ownerName;
  if (sent) {
    return (
      <div role="status" className="space-y-3 rounded-[var(--radius-lg)] border border-line bg-surface p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-success" aria-hidden="true" />
        <h1 className="text-2xl font-semibold">{t("sentTitle")}</h1>
        <p className="text-muted">{t("sentBody", { owner })}</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <header className="space-y-4">
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">{t("title", { recipient: invite.recipientName })}</h1>
        <p className="text-lg leading-relaxed text-muted">{t("intro", { owner: invite.ownerName })}</p>
        {invite.message && (
          <figure className="border-l-2 border-primary pl-4">
            <figcaption className="mb-1 text-xs text-muted">{t("from", { owner })}</figcaption>
            <blockquote className="whitespace-pre-line">{invite.message}</blockquote>
          </figure>
        )}
      </header>

      <form noValidate onSubmit={submit} className="relative space-y-6">
        <PublicField id="rf-authorName" label={t("authorName")} error={errors.authorName}>
          <input {...describedBy("rf-authorName", errors.authorName)} className="input" autoComplete="name" maxLength={120} value={form.authorName} onChange={(e) => set("authorName", e.target.value)} />
        </PublicField>
        <div className="grid gap-6 sm:grid-cols-2">
          <PublicField id="rf-authorTitle" label={t("authorTitle")} error={errors.authorTitle}>
            <input {...describedBy("rf-authorTitle", errors.authorTitle)} className="input" autoComplete="organization-title" maxLength={160} placeholder={t("authorTitlePlaceholder")} value={form.authorTitle} onChange={(e) => set("authorTitle", e.target.value)} />
          </PublicField>
          <PublicField id="rf-authorOrg" label={t("authorOrg")} error={errors.authorOrg}>
            <input {...describedBy("rf-authorOrg", errors.authorOrg)} className="input" autoComplete="organization" maxLength={160} placeholder={t("authorOrgPlaceholder")} value={form.authorOrg} onChange={(e) => set("authorOrg", e.target.value)} />
          </PublicField>
        </div>
        <PublicField id="rf-relationship" label={t("relationship")} error={errors.relationship}>
          <select {...describedBy("rf-relationship", errors.relationship)} className="input" value={form.relationship} onChange={(e) => set("relationship", e.target.value)}>
            <option value="" disabled>—</option>
            {RELATIONSHIPS.map((r) => <option key={r} value={r}>{t(`relationships.${r}`)}</option>)}
          </select>
        </PublicField>
        <PublicField id="rf-quote" label={t("quote")} hint={t("quoteHint")} error={errors.quote} aside={`${form.quote.trim().length}/1500`}>
          <textarea {...describedBy("rf-quote", errors.quote, t("quoteHint"))} className="input min-h-44" rows={7} maxLength={1500} placeholder={t("quotePlaceholder")} value={form.quote} onChange={(e) => set("quote", e.target.value)} />
        </PublicField>
        <div className="grid gap-6 sm:grid-cols-2">
          <PublicField id="rf-authorEmail" label={t("authorEmail")} hint={t("authorEmailHint")} error={errors.authorEmail}>
            <input {...describedBy("rf-authorEmail", errors.authorEmail, t("authorEmailHint"))} type="email" inputMode="email" autoComplete="email" className="input" maxLength={254} value={form.authorEmail} onChange={(e) => set("authorEmail", e.target.value)} />
          </PublicField>
          <PublicField id="rf-sourceUrl" label={t("sourceUrl")} error={errors.sourceUrl}>
            <input {...describedBy("rf-sourceUrl", errors.sourceUrl)} type="url" inputMode="url" className="input" maxLength={500} placeholder="https://www.linkedin.com/in/…" value={form.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} />
          </PublicField>
        </div>
        <div className="space-y-1.5">
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
            <input id="rf-consent" type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary)]" checked={form.consent}
              aria-invalid={errors.consent ? true : undefined} aria-describedby={errors.consent ? "rf-consent-error" : undefined}
              onChange={(e) => set("consent", e.target.checked)} />
            <span>{t.rich("consent", { owner: invite.ownerName, link: (c) => <a href={`/${locale}/privacy`} target="_blank" rel="noopener" className="underline underline-offset-2 text-primary">{c}</a> })}</span>
          </label>
          {errors.consent && <p id="rf-consent-error" role="alert" className="text-xs text-danger">{errors.consent}</p>}
        </div>
        <Honeypot value={form.website} onChange={(v) => set("website", v)} />
        {errors._ && <p role="alert" className="text-sm text-danger">{errors._}</p>}
        <div className="flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">{t("expires", { date: format.dateTime(new Date(invite.expiresAt), { dateStyle: "long" }) })}</p>
          <Button type="submit" variant="primary" size="lg" disabled={busy} className="shrink-0">
            <Send className="h-4 w-4" aria-hidden="true" />{busy ? t("sending") : t("send")}
          </Button>
        </div>
      </form>
    </div>
  );
}
