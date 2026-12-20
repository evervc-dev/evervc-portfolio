"use client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BookOpenCheck, Eye, MessageCircleQuestion, RefreshCcw, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip } from "@/components/ui/tooltip";
import { adminFetch, type Dashboard } from "@/features/admin/admin-api";
import { useAi } from "@/features/admin/use-ai";
import { PageTitle } from "@/features/admin/admin-shell";

export default function DashboardPage() {
  const [days, setDays] = useState<"7" | "30" | "90">("30");
  const q = useQuery({ queryKey: ["dashboard", days], queryFn: () => adminFetch<Dashboard>(`/admin/analytics?days=${days}`) });
  const reindex = useMutation({
    mutationFn: () => adminFetch("/admin/ai/reindex", { method: "POST" }),
    onSuccess: () => toast.success("Re-indexación en cola: los embeddings se regeneran en segundo plano"),
    onError: (e) => toast.error(e.message),
  });
  const d = q.data;
  const ai = useAi();
  const asked = ai !== false || !!d?.chatsPerDay.length;

  return (
    <>
      <PageTitle title="Dashboard" subtitle={asked ? "Qué se lee, qué le preguntan a tu IA y quién intenta entrar." : "Qué se lee y quién intenta entrar."}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <Segmented label="Periodo" size="sm" value={days} onChange={setDays} options={[{ value: "7", label: "7 días" }, { value: "30", label: "30 días" }, { value: "90", label: "90 días" }]} />
            {ai && <Tooltip content="Regenera todos los embeddings (útil si cambias de modelo)" side="bottom">
              <Button variant="secondary" size="sm" onClick={() => reindex.mutate()} disabled={reindex.isPending}><RefreshCcw className="h-4 w-4" aria-hidden="true" />Re-indexar IA</Button>
            </Tooltip>}
          </div>
        } />

      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi icon={<BookOpenCheck />} label="Artículos publicados" value={d?.publishedPosts} />
        <Kpi icon={<Eye />} label="Lecturas únicas" value={d?.views} />
        <Kpi icon={<ShieldAlert />} label="Logins fallidos" value={d?.failedLogins} tone={d && d.failedLogins > 10 ? "danger" : undefined} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {asked && <Panel title="Preguntas al asistente por día">
          {q.isPending ? <Skeleton className="h-40 w-full" /> : d?.chatsPerDay.length ? <Bars data={d.chatsPerDay} /> : <Empty />}
        </Panel>}
        <Panel title="Artículos más leídos">
          {q.isPending ? <Rows /> : d?.topPosts.length ? (
            <ol className="space-y-2">{d.topPosts.map((p, i) => (
              <li key={p.slug + p.locale} className="flex items-center gap-3 text-sm">
                <span className="w-5 font-mono text-xs text-muted">{i + 1}</span>
                <a href={`/${p.locale}/blog/${p.slug}`} target="_blank" className="flex-1 truncate hover:text-primary">{p.title}</a>
                <Badge>{p.locale}</Badge><span className="font-mono text-xs">{p.views}</span>
              </li>))}
            </ol>
          ) : <Empty />}
        </Panel>
        {asked && <Panel title="Preguntas frecuentes a la IA" hint="Ideas de artículos: lo que tus visitantes quieren saber">
          {q.isPending ? <Rows /> : d?.topQuestions.length ? (
            <ul className="space-y-2">{d.topQuestions.map((x) => (
              <li key={x.question} className="flex items-start gap-3 text-sm">
                <span className="flex-1">{x.question}</span>
                {!x.answered && <Badge tone="warning">sin fuente</Badge>}
                <span className="font-mono text-xs text-muted">×{x.times}</span>
              </li>))}
            </ul>
          ) : <Empty />}
        </Panel>}
        {asked && <Panel title="Sin respuesta en tu contenido" hint="El RAG no encontró fuentes: candidatos para escribir">
          {q.isPending ? <Rows /> : d?.unanswered.length ? (
            <ul className="space-y-2">{d.unanswered.map((x) => <li key={x.question} className="flex gap-3 text-sm"><span className="flex-1">{x.question}</span><span className="font-mono text-xs text-muted">×{x.times}</span></li>)}</ul>
          ) : <Empty />}
        </Panel>}
      </div>

      <Panel title="Auditoría de acceso al panel" className="mt-6">
        {q.isPending ? <Rows /> : d?.recentLogins.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs text-muted"><tr><th className="pb-2 font-medium">Fecha</th><th className="pb-2 font-medium">Correo</th><th className="pb-2 font-medium">Paso</th><th className="pb-2 font-medium">Resultado</th></tr></thead>
              <tbody className="divide-y divide-line">
                {d.recentLogins.map((l, i) => (
                  <tr key={i}>
                    <td className="py-2 font-mono text-xs">{new Date(l.at).toLocaleString("es")}</td>
                    <td className="py-2">{l.email}</td>
                    <td className="py-2"><Badge>{l.stage}</Badge></td>
                    <td className="py-2">{l.success ? <Badge tone="success">ok</Badge> : <Badge tone="danger">{l.reason}</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty />}
      </Panel>
    </>
  );
}

function Kpi({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value?: number; tone?: "danger" }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <span className={`grid h-11 w-11 place-items-center rounded-[var(--radius-md)] [&>svg]:h-5 [&>svg]:w-5 ${tone === "danger" ? "bg-danger/10 text-danger" : "bg-primary/10 text-primary"}`} aria-hidden="true">{icon}</span>
      <div>
        <p className="text-sm text-muted">{label}</p>
        {value === undefined ? <Skeleton className="mt-1 h-7 w-16" /> : <p className="text-2xl font-semibold tabular-nums">{value.toLocaleString("es")}</p>}
      </div>
    </div>
  );
}

function Panel({ title, hint, children, className }: { title: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-6 ${className ?? ""}`}>
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="text-xs text-muted">{hint}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Bars({ data }: { data: { day: string; count: number }[] }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div className="flex h-40 items-end gap-1" role="img" aria-label={`Preguntas por día, máximo ${max}`}>
      {data.map((d) => (
        <Tooltip key={d.day} content={`${d.day}: ${d.count}`} className="h-full flex-1">
          <span tabIndex={0} className="flex h-full w-full items-end">
            <span className="w-full rounded-t-[4px] bg-primary/80 transition-colors hover:bg-primary" style={{ height: `${Math.max(4, (d.count / max) * 100)}%` }} />
          </span>
        </Tooltip>
      ))}
    </div>
  );
}

const Rows = () => <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-5 w-full" />)}</div>;
const Empty = () => <EmptyState className="border-none py-6" icon={<MessageCircleQuestion />} title="Sin datos en este periodo" />;
