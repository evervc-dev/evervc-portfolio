"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ChevronDown, ImagePlus, Languages, ListChecks, Rocket, Save, SearchCheck, Sparkles, Tags, Wand2 } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import { toast } from "sonner";
import { useTheme } from "next-themes";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { LEAVE_UNSAVED, useConfirm } from "@/components/ui/confirm-dialog";
import { Menu } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { Toggle } from "@/components/ui/toggle";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/cn";
import { CopyButton } from "@/components/ui/copy-button";
import { adminFetch, json, type AdminPost } from "./admin-api";
import { useAi } from "./use-ai";
import { useLeaveGuard } from "./use-leave-guard";
import { apiFieldErrors, focusFirstError, FormField, isHttpUrl, RequiredNote, type FieldErrors } from "./form-field";
import "@uiw/react-md-editor/markdown-editor.css";

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), { ssr: false, loading: () => <Skeleton className="h-[620px] w-full" /> });

interface Draft { title: string; slug: string; excerpt: string; seoDescription: string; contentMd: string; coverImageUrl: string; tags: string; locale: "es" | "en"; translationKey: string | null }
const empty: Draft = { title: "", slug: "", excerpt: "", seoDescription: "", contentMd: "", coverImageUrl: "", tags: "", locale: "es", translationKey: null };

/** Mismas reglas que la API (BlogService.PostCommand): se marcan antes de enviar. */
export function validatePost(d: Draft): FieldErrors {
  const e: FieldErrors = {};
  const max = (k: keyof Draft, n: number) => { const len = String(d[k] ?? "").trim().length; if (len > n) e[k] = `Máximo ${n} caracteres (llevas ${len})`; };
  if (!d.title.trim()) e.title = "Escribe el título"; else max("title", 200);
  max("slug", 140);
  max("excerpt", 400);
  max("seoDescription", 170);
  if (d.coverImageUrl.trim() && !isHttpUrl(d.coverImageUrl)) e.coverImageUrl = "Sube una imagen o pega una URL que empiece por https://";
  const longTag = d.tags.split(",").map((t) => t.trim()).find((t) => t.length > 60);
  if (longTag) e.tags = `Cada etiqueta: máximo 60 caracteres («${longTag.slice(0, 20)}…»)`;
  return e;
}

const toDraft = (p: AdminPost): Draft => ({ title: p.title, slug: p.slug, excerpt: p.excerpt, seoDescription: p.seoDescription ?? "", contentMd: p.contentMd, coverImageUrl: p.coverImageUrl ?? "", tags: p.tags.join(", "), locale: p.locale, translationKey: p.translationKey });

export function PostEditor({ id }: { id: string | null }) {
  const router = useRouter();
  const search = useSearchParams();
  const fromId = search.get("from");
  const qc = useQueryClient();
  const { resolvedTheme } = useTheme();
  const [draft, setDraft] = useState<Draft>(empty);
  const [dirty, setDirty] = useState(false);
  const [livePreview, setLivePreview] = useState(true);
  const [review, setReview] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<{ tags: string[]; alternativeTitles: string[] } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const loaded = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const existing = useQuery({ queryKey: ["post", id], queryFn: () => adminFetch<AdminPost>(`/admin/posts/${id}`), enabled: !!id });
  // Versión en inglés ya guardada: su original está en la lista, con la misma translationKey
  const all = useQuery({ queryKey: ["posts"], queryFn: () => adminFetch<AdminPost[]>("/admin/posts"), enabled: existing.data?.locale === "en" });
  const ai = useAi();
  const source = useQuery({ queryKey: ["post", fromId], queryFn: () => adminFetch<AdminPost>(`/admin/posts/${fromId}`), enabled: !id && !!fromId });

  const [ask, confirmDialog] = useConfirm();
  const releaseGuard = useLeaveGuard(dirty, () => ask({ ...LEAVE_UNSAVED, body: "Los cambios que hiciste en este artículo se perderán." }));

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setDraft((d) => ({ ...d, [k]: v })); setDirty(true);
    setErrors((e) => { if (!(k in e)) return e; const next = { ...e }; delete next[k]; return next; });
  };

  /** Valida en el navegador y, si todo está bien, guarda (y publica si se pidió). */
  const trySave = (publish: boolean) => {
    const found = validatePost(draft);
    setErrors(found);
    const n = Object.keys(found).length;
    if (n) { toast.error(n === 1 ? "Revisa el campo marcado" : `Revisa los ${n} campos marcados`); focusFirstError(rootRef.current); return; }
    save.mutate(publish);
  };

  const payload = () => ({ ...draft, tags: draft.tags.split(",").map((t) => t.trim()).filter(Boolean), coverImageUrl: draft.coverImageUrl || null, seoDescription: draft.seoDescription || null });

  const save = useMutation({
    mutationFn: async (publish: boolean) => {
      let post = id
        ? await adminFetch<AdminPost>(`/admin/posts/${id}`, { method: "PUT", body: json(payload()) })
        : await adminFetch<AdminPost>("/admin/posts", { method: "POST", body: json(payload()) });
      if (publish && post.status !== "PUBLISHED") post = await adminFetch<AdminPost>(`/admin/posts/${post.id}/status`, { method: "POST", body: json({ status: "PUBLISHED" }) });
      return post;
    },
    onSuccess: async (post, publish) => {
      setDirty(false);
      await releaseGuard();
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.setQueryData(["post", post.id], post);
      toast.success(!publish ? "Guardado" : ai ? "Publicado. Indexando para la IA…" : "Publicado");
      if (!id) router.replace(`/admin/posts/${post.id}`);
    },
    onError: (e) => { const fe = apiFieldErrors(e); setErrors(fe); toast.error(e.message); if (Object.keys(fe).length) focusFirstError(rootRef.current); },
  });

  const original = source.data ?? all.data?.find((p) => p.translationKey === draft.translationKey && p.locale === "es");

  const copilot = useMutation({
    mutationFn: async (action: "seo" | "tags" | "review" | "translate") => {
      if (action === "translate") {
        const es = original;
        if (!es) throw new Error("No encuentro el artículo original en español");
        const { title, excerpt, seoDescription, contentMd, tags } = es;
        return { action, data: await adminFetch<unknown>("/admin/ai/translate", { method: "POST", body: json({ title, excerpt, seoDescription, contentMd, tags }) }) };
      }
      if (draft.contentMd.trim().length < 50) throw new Error("Escribe un poco más antes de pedir ayuda a la IA");
      const r = await adminFetch<unknown>(`/admin/ai/${action}`, { method: "POST", body: json({ title: draft.title, markdown: draft.contentMd }) });
      return { action, data: r };
    },
    onSuccess: ({ action, data }) => {
      if (action === "seo") {
        const d = data as { excerpt: string; metaDescription: string };
        setDraft((x) => ({ ...x, excerpt: d.excerpt, seoDescription: d.metaDescription })); setDirty(true);
        toast.success("Resumen y meta-descripción aplicados");
      } else if (action === "tags") {
        setSuggestions(data as { tags: string[]; alternativeTitles: string[] });
      } else if (action === "review") {
        setReview((data as { markdown: string }).markdown);
      } else {
        const d = data as Pick<Draft, "title" | "excerpt" | "seoDescription" | "contentMd"> & { tags: string[] };
        setDraft((x) => ({ ...x, ...d, tags: d.tags.join(", ") })); setDirty(true); setErrors({});
        toast.success("Traducido. El código quedó intacto; revisa el texto antes de publicar.");
      }
    },
    onError: (e) => toast.error(e.message),
  });

  useEffect(() => {
    if (loaded.current || (fromId && ai === undefined)) return;
    const s = source.data;
    const next = existing.data ? toDraft(existing.data)
      : s ? { ...empty, locale: "en" as const, translationKey: s.translationKey, coverImageUrl: s.coverImageUrl ?? "", tags: s.tags.join(", ") }
      : null;
    if (!next) return;
    loaded.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial desde el servidor (o del original a traducir)
    setDraft(next);
    if (!existing.data && ai) copilot.mutate("translate");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- una sola vez, al cargar
  }, [existing.data, source.data, ai]);

  const upload = async (file: File, target: "content" | "cover") => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const r = await adminFetch<{ url: string }>(`/admin/media?folder=${target === "cover" ? "covers" : "posts"}`, { method: "POST", body: form });
      if (target === "cover") set("coverImageUrl", r.url);
      else set("contentMd", `${draft.contentMd}\n\n![${file.name.replace(/\.[^.]+$/, "")}](${r.url})\n`);
      toast.success("Imagen subida a MinIO");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  if ((id && existing.isPending) || (fromId && source.isPending)) return <div className="space-y-4"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-[620px] w-full" /></div>;

  const status = existing.data?.status;
  return (
    <div ref={rootRef} className="space-y-6">
      {confirmDialog}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/posts" aria-label="Volver" className={buttonStyles({ variant: "ghost", size: "icon" })}><ArrowLeft className="h-4 w-4" aria-hidden="true" /></Link>
          <h1 className="text-2xl font-semibold">{id ? "Editar artículo" : fromId ? "Nueva traducción" : "Nuevo artículo"}</h1>
          {draft.locale === "en" && <Badge>EN</Badge>}
          {status && <Badge tone={status === "PUBLISHED" ? "success" : "neutral"} dot>{status}</Badge>}
          {dirty && <Badge tone="warning">sin guardar</Badge>}
        </div>
        {/* Split button: Guardar es la acción principal; publicar vive en el desplegable */}
        <div className="inline-flex">
          <Button variant="primary" className="rounded-r-none" disabled={save.isPending} onClick={() => trySave(false)}><Save className="h-4 w-4" aria-hidden="true" />Guardar</Button>
          <Menu label="Más opciones de guardado" items={[{ label: "Guardar y publicar", icon: <Rocket className="h-4 w-4" />, onSelect: () => trySave(true) }]}
            trigger={(p) => <button type="button" {...p} aria-label="Más opciones" className={cn(buttonStyles({ variant: "primary", size: "icon" }), "w-10 rounded-l-none border-l border-black/20")}><ChevronDown className="h-4 w-4" aria-hidden="true" /></button>} />
        </div>
      </div>

      {copilot.isPending && copilot.variables === "translate" && <p role="status" className="text-sm text-muted">Traduciendo el artículo desde el español… Puede tardar un minuto.</p>}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <FormField label="Título" required error={errors.title} aside={`${draft.title.length}/200`}>
            {(a) => <input {...a} placeholder="Título del artículo" value={draft.title} onChange={(e) => set("title", e.target.value)} className="input h-14 text-2xl font-semibold" />}
          </FormField>
          <div
            data-color-mode={resolvedTheme === "light" ? "light" : "dark"}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { const f = e.dataTransfer.files[0]; if (f?.type.startsWith("image/")) { e.preventDefault(); void upload(f, "content"); } }}
            onPaste={(e) => { const f = e.clipboardData.files[0]; if (f?.type.startsWith("image/")) { e.preventDefault(); void upload(f, "content"); } }}
            className={cn("overflow-hidden rounded-[var(--radius-md)] border border-line", uploading && "opacity-70")}
          >
            <MDEditor value={draft.contentMd} onChange={(v) => set("contentMd", v ?? "")} height={620} preview={livePreview ? "live" : "edit"}
              previewOptions={{ rehypePlugins: [[rehypeSanitize]] }} textareaProps={{ placeholder: "Escribe en Markdown. Arrastra o pega imágenes para subirlas a MinIO." }} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Toggle label="Vista previa en vivo" description="Editor dividido con preview a la derecha" checked={livePreview} onChange={setLivePreview} className="max-w-sm flex-1" />
            <p className="font-mono text-xs text-muted">{draft.contentMd.split(/\s+/).filter(Boolean).length} palabras</p>
          </div>
        </div>

        <aside className="space-y-4">
          {draft.locale === "en" && original && <SpanishOriginal post={original} open={ai === false} />}
          {ai && <section className="card space-y-4 p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />Copiloto IA</h2>
            <div className="grid grid-cols-2 gap-2">
              <CopilotButton icon={<SearchCheck />} label="SEO" hint="Resumen + meta-descripción" busy={copilot.isPending && copilot.variables === "seo"} onClick={() => copilot.mutate("seo")} />
              <CopilotButton icon={<Tags />} label="Etiquetas" hint="Etiquetas y títulos alternativos" busy={copilot.isPending && copilot.variables === "tags"} onClick={() => copilot.mutate("tags")} />
              <CopilotButton icon={<ListChecks />} label="Revisar" hint="Redacción técnica y claridad" busy={copilot.isPending && copilot.variables === "review"} onClick={() => copilot.mutate("review")} />
              {draft.locale === "en" && <CopilotButton icon={<Languages />} label={id || draft.contentMd ? "Traducir de nuevo" : "Traducir"} hint="Vuelve a traducir desde el artículo en español y reemplaza lo que hay. El código no se toca" busy={copilot.isPending && copilot.variables === "translate"} onClick={() => copilot.mutate("translate")} />}
            </div>
            {suggestions && (
              <div className="space-y-3 rounded-[var(--radius-sm)] bg-surface-2 p-3 text-sm">
                <div className="flex flex-wrap gap-1.5">{suggestions.tags.map((t) => <button key={t} type="button" onClick={() => set("tags", [...new Set([...draft.tags.split(",").map((x) => x.trim()).filter(Boolean), t])].join(", "))}><Badge tone="brand">+ {t}</Badge></button>)}</div>
                <ul className="space-y-1">{suggestions.alternativeTitles.map((t) => <li key={t}><button type="button" onClick={() => set("title", t)} className="text-left hover:text-primary"><Wand2 className="mr-1.5 inline h-3 w-3" aria-hidden="true" />{t}</button></li>)}</ul>
              </div>
            )}
          </section>}

          <section className="card space-y-4 p-5">
            <h2 className="font-semibold">Publicación</h2>
            <RequiredNote />
            <FormField label="Slug" error={errors.slug} hint="Parte final de la URL (/blog/mi-articulo). Vacío = se genera del título; se normaliza a minúsculas, números y guiones.">
              {(a) => <input {...a} value={draft.slug} onChange={(e) => set("slug", e.target.value)} className="input font-mono text-sm" placeholder="mi-articulo" />}
            </FormField>
            <FormField label="Resumen" error={errors.excerpt} aside={`${draft.excerpt.length}/400`} hint="Se ve en la tarjeta del blog. Vacío = se toma el inicio del texto.">
              {(a) => <textarea {...a} rows={3} value={draft.excerpt} onChange={(e) => set("excerpt", e.target.value)} className="input text-sm" />}
            </FormField>
            <FormField label="Meta-descripción SEO" error={errors.seoDescription} aside={`${draft.seoDescription.length}/155`} hint="El texto bajo el título en Google. Ideal: 120–155 caracteres (máx. 170).">
              {(a) => <textarea {...a} rows={3} maxLength={170} value={draft.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} className={cn("input text-sm", draft.seoDescription.length > 155 && "border-warning")} />}
            </FormField>
            <FormField label="Etiquetas" error={errors.tags} hint="Separadas por comas. Las nuevas se crean solas.">
              {(a) => <input {...a} value={draft.tags} onChange={(e) => set("tags", e.target.value)} className="input text-sm" placeholder="Spring Security, Docker" />}
            </FormField>
            <FormField label="Portada" error={errors.coverImageUrl} hint="Imagen horizontal (21:9), máx. 8 MB. Sube el archivo o pega la URL directa de la imagen.">
              {(a) => (
                <>
                  <div className="flex gap-2">
                    <input {...a} type="url" inputMode="url" value={draft.coverImageUrl} onChange={(e) => set("coverImageUrl", e.target.value)} className="input text-sm" placeholder="https://…" />
                    <label className={buttonStyles({ variant: "secondary", size: "icon", className: "shrink-0 cursor-pointer" })} aria-label="Subir portada">
                      <ImagePlus className="h-4 w-4" aria-hidden="true" />
                      <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f, "cover"); }} />
                    </label>
                  </div>
                  {draft.coverImageUrl && isHttpUrl(draft.coverImageUrl) && <CoverPreview key={draft.coverImageUrl} url={draft.coverImageUrl} />}
                </>
              )}
            </FormField>
          </section>
        </aside>
      </div>

      <Modal open={review !== null} onClose={() => setReview(null)} title="Revisión del copiloto" className="w-[min(92vw,720px)]">
        <div className="prose prose-sm max-w-none dark:prose-invert"><ReactMarkdown rehypePlugins={[rehypeSanitize]}>{review ?? ""}</ReactMarkdown></div>
      </Modal>
    </div>
  );
}

/** El artículo en español junto al editor: para traducir a mano o comprobar lo que hizo la IA. */
function SpanishOriginal({ post, open }: { post: AdminPost; open: boolean }) {
  return (
    <details className="card p-5" open={open}>
      <summary className="cursor-pointer font-semibold">Original en español</summary>
      <div lang="es" className="mt-4 max-h-[60vh] space-y-3 overflow-y-auto text-sm leading-relaxed">
        <p className="font-medium">{post.title}</p>
        {post.excerpt && <p className="text-muted">{post.excerpt}</p>}
        <pre className="whitespace-pre-wrap break-words border-t border-line pt-3 font-mono text-xs leading-relaxed">{post.contentMd}</pre>
      </div>
      <CopyButton text={post.contentMd} label="Copiar el texto en español" className="mt-3 h-9 w-9" />
    </details>
  );
}

function CopilotButton({ icon, label, hint, busy, onClick }: { icon: React.ReactElement; label: string; hint: string; busy: boolean; onClick: () => void }) {
  return (
    <Tooltip content={hint} className="w-full">
      <button type="button" onClick={onClick} disabled={busy}
        className="flex w-full flex-col items-start gap-1.5 rounded-[var(--radius-sm)] border border-line p-3 text-left text-sm transition-colors hover:border-primary/50 hover:bg-surface-2 disabled:opacity-60 [&>svg]:h-4 [&>svg]:w-4 [&>svg]:text-primary">
        {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" /> : icon}
        <span className="font-medium">{label}</span>
      </button>
    </Tooltip>
  );
}

/**
 * Vista previa de la portada. Si la URL no carga como imagen (p. ej. el enlace a un artículo en vez de a su imagen)
 * lo dice aquí, antes de publicar, en lugar de dejar un hueco en el sitio.
 */
function CoverPreview({ url }: { url: string }) {
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  if (state === "error") {
    return (
      <p role="alert" className="mt-2 rounded-[var(--radius-md)] border border-warning/40 bg-warning/10 p-3 text-xs leading-relaxed">
        Esta URL no se pudo mostrar como imagen. Si es la página de un artículo, abre la imagen y usa «Copiar dirección de imagen»
        (suele terminar en .jpg, .png o .webp), o mejor descárgala y súbela con el botón: las imágenes externas pueden desaparecer.
      </p>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- vista previa de una URL arbitraria del editor
    <img src={url} alt="Vista previa de la portada" onLoad={() => setState("ok")} onError={() => setState("error")}
      className={cn("mt-2 aspect-[21/9] w-full rounded-[var(--radius-md)] border border-line bg-surface object-cover", state === "loading" && "animate-pulse")} />
  );
}
