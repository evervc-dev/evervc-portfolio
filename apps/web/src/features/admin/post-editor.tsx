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
import { Menu } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { Toggle } from "@/components/ui/toggle";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/cn";
import { adminFetch, json, type AdminPost } from "./admin-api";
import { i18nEnabled } from "@/i18n/routing";
import "@uiw/react-md-editor/markdown-editor.css";

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), { ssr: false, loading: () => <Skeleton className="h-[620px] w-full" /> });

interface Draft { title: string; slug: string; excerpt: string; seoDescription: string; contentMd: string; coverImageUrl: string; tags: string; locale: "es" | "en"; translationKey: string | null }
const empty: Draft = { title: "", slug: "", excerpt: "", seoDescription: "", contentMd: "", coverImageUrl: "", tags: "", locale: "es", translationKey: null };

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
  const loaded = useRef(false);

  const existing = useQuery({ queryKey: ["post", id], queryFn: () => adminFetch<AdminPost>(`/admin/posts/${id}`), enabled: !!id });
  const source = useQuery({ queryKey: ["post", fromId], queryFn: () => adminFetch<AdminPost>(`/admin/posts/${fromId}`), enabled: !id && !!fromId });

  useEffect(() => {
    if (loaded.current) return;
    const s = source.data;
    const next = existing.data ? toDraft(existing.data)
      : s ? { ...toDraft(s), slug: "", locale: (s.locale === "es" ? "en" : "es") as Draft["locale"], translationKey: s.translationKey, title: `[${s.locale === "es" ? "EN" : "ES"}] ${s.title}` }
      : null;
    if (!next) return;
    loaded.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial desde el servidor (o del original a traducir)
    setDraft(next);
  }, [existing.data, source.data]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => { setDraft((d) => ({ ...d, [k]: v })); setDirty(true); };

  const payload = () => ({ ...draft, tags: draft.tags.split(",").map((t) => t.trim()).filter(Boolean), coverImageUrl: draft.coverImageUrl || null, seoDescription: draft.seoDescription || null });

  const save = useMutation({
    mutationFn: async (publish: boolean) => {
      let post = id
        ? await adminFetch<AdminPost>(`/admin/posts/${id}`, { method: "PUT", body: json(payload()) })
        : await adminFetch<AdminPost>("/admin/posts", { method: "POST", body: json(payload()) });
      if (publish && post.status !== "PUBLISHED") post = await adminFetch<AdminPost>(`/admin/posts/${post.id}/status`, { method: "POST", body: json({ status: "PUBLISHED" }) });
      return post;
    },
    onSuccess: (post, publish) => {
      setDirty(false);
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.setQueryData(["post", post.id], post);
      toast.success(publish ? "Publicado. Indexando para la IA…" : "Guardado");
      if (!id) router.replace(`/admin/posts/${post.id}`);
    },
    onError: (e) => toast.error(e.message),
  });

  const copilot = useMutation({
    mutationFn: async (action: "seo" | "tags" | "review" | "translate") => {
      if (draft.contentMd.trim().length < 50) throw new Error("Escribe un poco más antes de pedir ayuda a la IA");
      if (action === "translate") {
        const target = draft.locale;
        const md = `# ${draft.title.replace(/^\[(EN|ES)\]\s*/, "")}\n\n${draft.excerpt}\n\n---\n\n${draft.contentMd}`;
        const r = await adminFetch<{ markdown: string }>("/admin/ai/translate", { method: "POST", body: json({ markdown: md, targetLocale: target }) });
        return { action, data: r };
      }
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
        const md = (data as { markdown: string }).markdown;
        const [head, ...rest] = md.split(/\n-{3,}\n/);
        const lines = (head ?? "").trim().split("\n");
        const title = (lines[0] ?? "").replace(/^#\s*/, "");
        const excerpt = lines.slice(1).join(" ").trim();
        setDraft((x) => ({ ...x, title, excerpt, contentMd: rest.join("\n---\n").trim() })); setDirty(true);
        toast.success("Traducido. El código quedó intacto; revisa el texto antes de publicar.");
      }
    },
    onError: (e) => toast.error(e.message),
  });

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/posts" aria-label="Volver" className={buttonStyles({ variant: "ghost", size: "icon" })}><ArrowLeft className="h-4 w-4" aria-hidden="true" /></Link>
          <h1 className="text-2xl font-semibold">{id ? "Editar artículo" : fromId ? "Nueva traducción" : "Nuevo artículo"}</h1>
          {status && <Badge tone={status === "PUBLISHED" ? "success" : "neutral"} dot>{status}</Badge>}
          {dirty && <Badge tone="warning">sin guardar</Badge>}
        </div>
        {/* Split button: Guardar es la acción principal; publicar vive en el desplegable */}
        <div className="inline-flex">
          <Button variant="primary" className="rounded-r-none" disabled={save.isPending} onClick={() => save.mutate(false)}><Save className="h-4 w-4" aria-hidden="true" />Guardar</Button>
          <Menu label="Más opciones de guardado" items={[{ label: "Guardar y publicar", icon: <Rocket className="h-4 w-4" />, onSelect: () => save.mutate(true) }]}
            trigger={(p) => <button type="button" {...p} aria-label="Más opciones" className={cn(buttonStyles({ variant: "primary", size: "icon" }), "w-10 rounded-l-none border-l border-black/20")}><ChevronDown className="h-4 w-4" aria-hidden="true" /></button>} />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <input aria-label="Título" placeholder="Título del artículo" value={draft.title} onChange={(e) => set("title", e.target.value)} className="input h-14 text-2xl font-semibold" />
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
          <section className="card space-y-4 p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />Copiloto IA</h2>
            <div className="grid grid-cols-2 gap-2">
              <CopilotButton icon={<SearchCheck />} label="SEO" hint="Resumen + meta-descripción" busy={copilot.isPending && copilot.variables === "seo"} onClick={() => copilot.mutate("seo")} />
              <CopilotButton icon={<Tags />} label="Etiquetas" hint="Etiquetas y títulos alternativos" busy={copilot.isPending && copilot.variables === "tags"} onClick={() => copilot.mutate("tags")} />
              <CopilotButton icon={<ListChecks />} label="Revisar" hint="Redacción técnica y claridad" busy={copilot.isPending && copilot.variables === "review"} onClick={() => copilot.mutate("review")} />
              {i18nEnabled && <CopilotButton icon={<Languages />} label={`→ ${draft.locale.toUpperCase()}`} hint={`Traducir el texto a ${draft.locale === "es" ? "español" : "inglés"} sin tocar el código`} busy={copilot.isPending && copilot.variables === "translate"} onClick={() => copilot.mutate("translate")} />}
            </div>
            {suggestions && (
              <div className="space-y-3 rounded-[var(--radius-sm)] bg-surface-2 p-3 text-sm">
                <div className="flex flex-wrap gap-1.5">{suggestions.tags.map((t) => <button key={t} type="button" onClick={() => set("tags", [...new Set([...draft.tags.split(",").map((x) => x.trim()).filter(Boolean), t])].join(", "))}><Badge tone="brand">+ {t}</Badge></button>)}</div>
                <ul className="space-y-1">{suggestions.alternativeTitles.map((t) => <li key={t}><button type="button" onClick={() => set("title", t)} className="text-left hover:text-primary"><Wand2 className="mr-1.5 inline h-3 w-3" aria-hidden="true" />{t}</button></li>)}</ul>
              </div>
            )}
          </section>

          <section className="card space-y-4 p-5">
            <h2 className="font-semibold">Publicación</h2>
            {i18nEnabled && (
              <div className="space-y-1.5">
                <span className="text-sm font-medium">Idioma</span>
                <Segmented label="Idioma" size="sm" value={draft.locale} onChange={(v) => !id && set("locale", v)} options={[{ value: "es", label: "Español" }, { value: "en", label: "English" }]} />
              </div>
            )}
            <Labeled label="Slug" hint="Vacío = se genera del título"><input value={draft.slug} onChange={(e) => set("slug", e.target.value)} className="input font-mono text-sm" placeholder="mi-articulo" /></Labeled>
            <Labeled label="Resumen"><textarea rows={3} value={draft.excerpt} onChange={(e) => set("excerpt", e.target.value)} className="input text-sm" /></Labeled>
            <Labeled label="Meta-descripción SEO" hint={`${draft.seoDescription.length}/155`}>
              <textarea rows={3} maxLength={170} value={draft.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} className={cn("input text-sm", draft.seoDescription.length > 155 && "border-warning")} />
            </Labeled>
            <Labeled label="Etiquetas" hint="Separadas por comas"><input value={draft.tags} onChange={(e) => set("tags", e.target.value)} className="input text-sm" placeholder="Spring Security, Docker" /></Labeled>
            <Labeled label="Portada">
              <div className="flex gap-2">
                <input value={draft.coverImageUrl} onChange={(e) => set("coverImageUrl", e.target.value)} className="input text-sm" placeholder="https://…" />
                <label className={buttonStyles({ variant: "secondary", size: "icon", className: "shrink-0 cursor-pointer" })} aria-label="Subir portada">
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f, "cover"); }} />
                </label>
              </div>
              {draft.coverImageUrl && <CoverPreview key={draft.coverImageUrl} url={draft.coverImageUrl} />}
            </Labeled>
          </section>
        </aside>
      </div>

      <Modal open={review !== null} onClose={() => setReview(null)} title="Revisión del copiloto" className="w-[min(92vw,720px)]">
        <div className="prose prose-sm max-w-none dark:prose-invert"><ReactMarkdown rehypePlugins={[rehypeSanitize]}>{review ?? ""}</ReactMarkdown></div>
      </Modal>
    </div>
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

function Labeled({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="flex justify-between text-sm font-medium">{label}{hint && <span className="font-mono text-xs font-normal text-muted">{hint}</span>}</span>
      {children}
    </label>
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
