"use client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { BarChart3, FileText, FolderGit2, Images, Inbox, Languages, LogOut, Menu as MenuIcon, Settings2, X, ExternalLink } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { buttonStyles } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/cn";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { useInboxCount } from "./inbox-api";
import { adminFetch, ApiError } from "./admin-api";

const nav = [
  { href: "/admin", label: "Dashboard", icon: BarChart3 },
  { href: "/admin/inbox", label: "Bandeja", icon: Inbox },
  { href: "/admin/posts", label: "Artículos", icon: FileText },
  { href: "/admin/portfolio", label: "Portafolio", icon: FolderGit2 },
  { href: "/admin/translations", label: "Inglés", icon: Languages },
  { href: "/admin/media", label: "Archivos", icon: Images },
  { href: "/admin/site", label: "Ajustes", icon: Settings2 },
];

export function AdminRoot({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: (n, e) => (e as { status?: number }).status !== 401 && n < 2 } } }));
  const pathname = usePathname();
  return <QueryClientProvider client={client}>{pathname.startsWith("/admin/login") ? children : <Shell>{children}</Shell>}</QueryClientProvider>;
}

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [ask, confirmDialog] = useConfirm();
  const inbox = useInboxCount();
  const me = useQuery({ queryKey: ["me"], queryFn: () => adminFetch<{ email: string }>("/auth/me") });
  // eslint-disable-next-line react-hooks/set-state-in-effect -- cerrar el menú móvil al navegar
  useEffect(() => setOpen(false), [pathname]);

  const logout = async () => {
    const ok = await ask({
      title: "¿Cerrar sesión?",
      body: "Para volver a entrar necesitarás tu contraseña y el código de tu app de autenticación.",
      confirmLabel: "Cerrar sesión",
      cancelLabel: "Seguir en el panel",
    });
    if (!ok) return;
    setOpen(false);
    await adminFetch("/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/admin/login");
  };

  // El panel solo se pinta con la sesión confirmada. Sin sesión (401) adminFetch ya redirige al login:
  // mientras tanto se mantiene el esqueleto, así nunca se ve el panel "por un momento".
  if (!me.isSuccess) {
    const unauthorized = me.error instanceof ApiError && me.error.status === 401;
    if (me.isError && !unauthorized) {
      return (
        <div className="grid min-h-dvh place-items-center px-5 text-center">
          <div className="space-y-4">
            <p className="text-muted">No se pudo contactar con la API.</p>
            <button type="button" onClick={() => me.refetch()} className={buttonStyles({ variant: "secondary" })}>Reintentar</button>
          </div>
        </div>
      );
    }
    return <div className="grid min-h-dvh place-items-center" aria-busy="true"><Skeleton className="h-10 w-48" /></div>;
  }

  const sidebar = (
    <nav aria-label="Admin" className="flex h-full flex-col gap-1 p-4">
      <Link href="/admin" className="mb-6 px-2"><Logo /></Link>
      {nav.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={cn("flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm", active ? "bg-primary/10 font-medium text-primary" : "text-muted hover:bg-surface-2 hover:text-fg")}>
            <Icon className="h-4 w-4" aria-hidden="true" />{label}
            {href === "/admin/inbox" && inbox > 0 && (
              <span className="ml-auto rounded-full bg-primary px-2 py-0.5 font-mono text-[11px] font-semibold text-primary-fg">
                {inbox}<span className="sr-only"> pendientes</span>
              </span>
            )}
          </Link>
        );
      })}
      <a href="/" target="_blank" className="flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm text-muted hover:bg-surface-2 hover:text-fg">
        <ExternalLink className="h-4 w-4" aria-hidden="true" />Ver sitio
      </a>
      <div className="mt-auto space-y-3 border-t border-line pt-4">
        <p className="truncate px-2 font-mono text-xs text-muted">{me.data?.email}</p>
        <div className="flex items-center gap-1">
          <ThemeToggle label="Cambiar tema" />
          <button type="button" onClick={logout} className={buttonStyles({ variant: "ghost", size: "sm" })}><LogOut className="h-4 w-4" aria-hidden="true" />Salir</button>
        </div>
      </div>
    </nav>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      {confirmDialog}
      <aside className="sticky top-0 hidden h-dvh border-r border-line bg-chrome lg:block">{sidebar}</aside>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-chrome/90 px-4 backdrop-blur lg:hidden">
        <Logo />
        <button type="button" onClick={() => setOpen(true)} aria-label="Abrir menú" aria-expanded={open} className={buttonStyles({ variant: "ghost", size: "icon" })}>
          <MenuIcon className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 border-r border-line bg-surface animate-fade-up">
            <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar menú" className={cn(buttonStyles({ variant: "ghost", size: "icon" }), "absolute top-3 right-3")}><X className="h-5 w-5" aria-hidden="true" /></button>
            {sidebar}
          </div>
        </div>
      )}
      <main className="min-w-0 px-5 py-8 md:px-10 md:py-12">{children}</main>
    </div>
  );
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div><h1 className="text-3xl font-semibold tracking-tight">{title}</h1>{subtitle && <p className="mt-1 text-muted">{subtitle}</p>}</div>
      {action}
    </div>
  );
}
