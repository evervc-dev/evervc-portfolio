"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Inbox, Link2, Mail, MessageSquareQuote, Plus, Reply, Trash2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { CopyButton } from "@/components/ui/copy-button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { adminFetch, json } from "@/features/admin/admin-api";
import { PageTitle } from "@/features/admin/admin-shell";
import {
  inviteUrl, REASON_LABEL, useInvites, useMessages, useRecommendations, type AdminRecommendation, type ContactMessage, type Invite,
} from "@/features/admin/inbox-api";
import { cn } from "@/lib/cn";
import { env } from "@/lib/env";

type Tab = "messages" | "recommendations";
const date = (iso: string) => new Date(iso).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
const RELATION: Record<string, string> = { TEACHER: "Docente", MANAGER: "Jefe/a", COLLEAGUE: "Colega", CLASSMATE: "Compañero/a de estudios", CLIENT: "Cliente", OTHER: "Otra relación" };

export default function InboxAdmin() {
  return <Suspense><InboxTabs /></Suspense>;
}

function InboxTabs() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab: Tab = params.get("tab") === "recommendations" ? "recommendations" : "messages";
  const messages = useMessages();
  const recs = useRecommendations();
  const unread = messages.data?.filter((m) => !m.readAt).length ?? 0;
  const pending = recs.data?.filter((r) => r.status === "PENDING").length ?? 0;
  const count = (n: number) => (n ? ` · ${n}` : "");
  return (
    <>
      <PageTitle title="Bandeja" subtitle="Mensajes del formulario de contacto y recomendaciones por revisar." />
      <Segmented label="Bandeja" value={tab} className="mb-8"
        onChange={(t) => router.replace(t === "messages" ? pathname : `${pathname}?tab=${t}`, { scroll: false })}
        options={[{ value: "messages", label: `Mensajes${count(unread)}` }, { value: "recommendations", label: `Recomendaciones${count(pending)}` }]} />
      {tab === "messages" ? <Messages /> : <Recommendations />}
    </>
  );
}

// ---------------- Mensajes ----------------

function Messages() {
  const qc = useQueryClient();
  const q = useMessages();
  const [ask, confirmDialog] = useConfirm();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = q.data?.find((m) => m.id === openId) ?? null;
  const setRead = useMutation({
    mutationFn: ({ id, read }: { id: string; read: boolean }) => adminFetch(`/admin/contact/${id}/read`, { method: "PUT", body: json({ read }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "contact"] }),
  });
  const remove = useMutation({
    mutationFn: (id: string) => adminFetch(`/admin/contact/${id}`, { method: "DELETE" }),
    onSuccess: () => { setOpenId(null); qc.invalidateQueries({ queryKey: ["admin", "contact"] }); toast.success("Mensaje eliminado"); },
    onError: (e) => toast.error(e.message),
  });

  const show = (m: ContactMessage) => {
    setOpenId(m.id);
    if (!m.readAt) setRead.mutate({ id: m.id, read: true });
  };
  const del = async (m: ContactMessage) => {
    if (await ask({ title: `¿Eliminar el mensaje de ${m.name}?`, body: "Esta acción no se puede deshacer.", confirmLabel: "Eliminar", danger: true })) remove.mutate(m.id);
  };

  if (q.isLoading) return <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 w-full" />)}</div>;
  if (!q.data?.length) return <EmptyState icon={<Inbox />} title="Sin mensajes" body="Lo que te escriban desde el formulario de Contacto aparecerá aquí. Se borran solos al cumplir un año." />;

  return (
    <>
      <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface">
        {q.data.map((m) => (
          <li key={m.id}>
            <button type="button" onClick={() => show(m)} className="flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-surface-2 focus-visible:bg-surface-2">
              <span aria-hidden="true" className={cn("mt-2 h-2 w-2 shrink-0 rounded-full", m.readAt ? "bg-transparent" : "bg-primary")} />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className={cn("truncate", !m.readAt && "font-semibold")}>{m.name}</span>
                  <Badge tone={m.reason === "JOB" ? "brand" : "neutral"}>{REASON_LABEL[m.reason]}</Badge>
                  {!m.readAt && <span className="sr-only">(sin leer)</span>}
                </span>
                <span className="mt-1 line-clamp-2 block text-sm text-muted">{m.message}</span>
              </span>
              <span className="shrink-0 font-mono text-xs text-muted">{date(m.createdAt)}</span>
            </button>
          </li>
        ))}
      </ul>
      <Modal open={!!open} onClose={() => setOpenId(null)} title={open ? `${open.name} · ${REASON_LABEL[open.reason]}` : ""}
        footer={open && (
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={() => { setRead.mutate({ id: open.id, read: false }); setOpenId(null); }}>Marcar como no leído</Button>
              <Button variant="ghost" size="sm" className="hover:text-danger" onClick={() => del(open)}><Trash2 className="h-4 w-4" aria-hidden="true" />Eliminar</Button>
            </div>
            <a href={`mailto:${open.email}?subject=${encodeURIComponent("Re: tu mensaje en mi portafolio")}`} className={buttonStyles({ variant: "primary" })}>
              <Reply className="h-4 w-4" aria-hidden="true" />Responder
            </a>
          </div>
        )}>
        {open && (
          <div className="space-y-4">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5"><Mail className="h-4 w-4" aria-hidden="true" />{open.email}</span>
              <CopyButton text={open.email} label="Copiar correo" className="h-8 w-8" />
              <span className="font-mono text-xs">{new Date(open.createdAt).toLocaleString("es")}</span>
            </p>
            <p className="whitespace-pre-line leading-relaxed">{open.message}</p>
          </div>
        )}
      </Modal>
      {confirmDialog}
    </>
  );
}

// ---------------- Recomendaciones ----------------

function Recommendations() {
  const qc = useQueryClient();
  const recs = useRecommendations();
  const [ask, confirmDialog] = useConfirm();
  const pending = recs.data?.filter((r) => r.status === "PENDING") ?? [];
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin", "recommendations"] });
    qc.invalidateQueries({ queryKey: ["admin", "recommendation-invites"] });
  };
  const approve = useMutation({
    mutationFn: (id: string) => adminFetch(`/admin/portfolio/recommendations/${id}/approve`, { method: "POST" }),
    onSuccess: () => { refresh(); toast.success("Aprobada y publicada · la web se revalida sola"); },
    onError: (e) => toast.error(e.message),
  });
  const reject = useMutation({
    mutationFn: (id: string) => adminFetch(`/admin/portfolio/recommendations/${id}`, { method: "DELETE" }),
    onSuccess: () => { refresh(); toast.success("Recomendación descartada"); },
    onError: (e) => toast.error(e.message),
  });
  const discard = async (r: AdminRecommendation) => {
    if (await ask({ title: `¿Descartar la recomendación de ${r.authorName}?`, body: "Se elimina y no se publica. Su enlace ya se usó: si quieres otra, envíale una invitación nueva.", confirmLabel: "Descartar", danger: true })) reject.mutate(r.id);
  };

  return (
    <div className="space-y-12">
      <section aria-labelledby="pending-title" className="space-y-4">
        <h2 id="pending-title" className="text-lg font-semibold">Por revisar</h2>
        {recs.isLoading ? <Skeleton className="h-40 w-full" /> : pending.length === 0 ? (
          <p className="text-sm text-muted">No hay recomendaciones nuevas. Cuando alguien use tu invitación, aparecerá aquí para que la apruebes.</p>
        ) : (
          <ul className="space-y-4">
            {pending.map((r) => (
              <li key={r.id} className="space-y-4 rounded-[var(--radius-lg)] border border-line bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{r.authorName}</p>
                    <p className="text-sm text-muted">{[r.authorTitle, r.authorOrg].filter(Boolean).join(" · ") || RELATION[r.relationship]} · {RELATION[r.relationship]}</p>
                  </div>
                  {r.submittedAt && <span className="font-mono text-xs text-muted">{date(r.submittedAt)}</span>}
                </div>
                <blockquote className="whitespace-pre-line border-l-2 border-line pl-4 leading-relaxed">{r.quote.es}</blockquote>
                <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                  {r.authorEmail && <a href={`mailto:${r.authorEmail}`} className="hover:text-fg">{r.authorEmail}</a>}
                  {r.sourceUrl && <a href={r.sourceUrl} target="_blank" rel="noreferrer" className="hover:text-fg">Perfil enlazado ↗</a>}
                </p>
                <div className="flex justify-end gap-2 border-t border-line pt-4">
                  <Button variant="ghost" onClick={() => discard(r)} disabled={reject.isPending}>Descartar</Button>
                  <Button variant="primary" onClick={() => approve.mutate(r.id)} disabled={approve.isPending}><Check className="h-4 w-4" aria-hidden="true" />Aprobar y publicar</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Invites />
      {confirmDialog}
    </div>
  );
}

const STATE: Record<Invite["state"], { label: string; tone: "brand" | "success" | "neutral" }> = {
  ACTIVE: { label: "Esperando", tone: "brand" }, USED: { label: "Recibida", tone: "success" }, EXPIRED: { label: "Caducada", tone: "neutral" },
};

function Invites() {
  const qc = useQueryClient();
  const q = useInvites();
  const [ask, confirmDialog] = useConfirm();
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ recipientName: "", message: "" });
  const [error, setError] = useState<string | null>(null);
  const [link, setLink] = useState<{ name: string; url: string } | null>(null);
  const create = useMutation({
    mutationFn: () => adminFetch<{ token: string; invite: Invite }>("/admin/portfolio/recommendation-invites", { method: "POST", body: json(draft) }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["admin", "recommendation-invites"] });
      setLink({ name: r.invite.recipientName, url: inviteUrl(env.siteUrl, r.token) });
      setDraft({ recipientName: "", message: "" });
    },
    onError: (e) => setError(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => adminFetch(`/admin/portfolio/recommendation-invites/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "recommendation-invites"] }); toast.success("Invitación eliminada"); },
    onError: (e) => toast.error(e.message),
  });
  const close = () => { setCreating(false); setLink(null); setError(null); };
  const del = async (i: Invite) => {
    const active = i.state === "ACTIVE";
    if (await ask({ title: active ? `¿Anular la invitación de ${i.recipientName}?` : "¿Quitar de la lista?",
      body: active ? "El enlace dejará de funcionar." : "La recomendación recibida, si la hay, no se toca.", confirmLabel: active ? "Anular" : "Quitar", danger: active })) remove.mutate(i.id);
  };

  return (
    <section aria-labelledby="invites-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="invites-title" className="text-lg font-semibold">Invitaciones</h2>
          <p className="text-sm text-muted">Un enlace privado por persona, de un solo uso y válido 30 días.</p>
        </div>
        <Button variant="secondary" onClick={() => setCreating(true)}><Plus className="h-4 w-4" aria-hidden="true" />Nueva invitación</Button>
      </div>
      {q.isLoading ? <Skeleton className="h-24 w-full" /> : !q.data?.length ? (
        <EmptyState icon={<MessageSquareQuote />} title="Aún no has invitado a nadie" body="Pide a docentes, compañeros o clientes que escriban sobre ti: recibes su texto aquí y decides si se publica." />
      ) : (
        <ul className="divide-y divide-line rounded-[var(--radius-lg)] border border-line bg-surface">
          {q.data.map((i) => (
            <li key={i.id} className="flex items-center gap-3 px-4 py-3">
              <Link2 className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{i.recipientName}</p>
                <p className="font-mono text-xs text-muted">
                  {i.state === "USED" && i.usedAt ? `Recibida el ${date(i.usedAt)}` : i.state === "ACTIVE" ? `Caduca el ${date(i.expiresAt)}` : `Caducó el ${date(i.expiresAt)}`}
                </p>
              </div>
              <Badge tone={STATE[i.state].tone}>{STATE[i.state].label}</Badge>
              <button type="button" onClick={() => del(i)} aria-label={`${i.state === "ACTIVE" ? "Anular" : "Quitar"} invitación de ${i.recipientName}`}
                className={buttonStyles({ variant: "ghost", size: "icon", className: "hover:text-danger" })}><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}

      <Modal open={creating} onClose={close} title={link ? "Enlace listo" : "Nueva invitación"}
        footer={link ? <Button variant="primary" onClick={close}>Listo</Button> : (
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={close}>Cancelar</Button>
            <Button variant="primary" disabled={create.isPending} onClick={() => {
              if (!draft.recipientName.trim()) { setError("Escribe a quién se la pides"); return; }
              setError(null); create.mutate();
            }}>Crear enlace</Button>
          </div>
        )}>
        {link ? (
          <div className="space-y-4">
            <p>Envíale este enlace a <strong>{link.name}</strong> por WhatsApp, correo o LinkedIn.</p>
            <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-line bg-surface-2 p-2 pl-3">
              <code className="min-w-0 flex-1 truncate font-mono text-xs">{link.url}</code>
              <CopyButton text={link.url} label="Copiar enlace" className="h-9 w-9 shrink-0" />
            </div>
            <p className="text-sm text-warning">Cópialo ahora: por seguridad no se vuelve a mostrar. Si lo pierdes, anula esta invitación y crea otra.</p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="inv-name" className="block text-sm font-medium">¿A quién se la pides? <span className="text-danger">*</span></label>
              <input id="inv-name" className="input" maxLength={120} placeholder="Prof. Marta López" value={draft.recipientName}
                aria-invalid={error ? true : undefined} aria-describedby={error ? "inv-error" : "inv-name-hint"}
                onChange={(e) => { setDraft({ ...draft, recipientName: e.target.value }); setError(null); }} />
              {error ? <p id="inv-error" role="alert" className="text-xs text-danger">{error}</p> : <p id="inv-name-hint" className="text-xs text-muted">Se muestra en el saludo de su página: «Hola, Prof. Marta López».</p>}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="inv-msg" className="block text-sm font-medium">Mensaje para esa persona <span className="font-normal text-muted">(opcional)</span></label>
              <textarea id="inv-msg" className="input" rows={4} maxLength={500} value={draft.message}
                placeholder="¡Hola! Estoy armando mi portafolio y me ayudaría mucho que contaras cómo fue trabajar conmigo en…"
                onChange={(e) => setDraft({ ...draft, message: e.target.value })} />
              <p className="text-right font-mono text-xs text-muted">{draft.message.length}/500</p>
            </div>
          </div>
        )}
      </Modal>
      {confirmDialog}
    </section>
  );
}
