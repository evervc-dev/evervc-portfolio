import type { CSSProperties, ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { BrainCircuit, Cloud, Code2, Database, Layers, Server, ShieldCheck } from "lucide-react";
import { CopyButton } from "@/components/ui/copy-button";
import { EmptyState } from "@/components/ui/empty-state";
import { isTooDark, techIcon } from "@/lib/tech-icons";
import type { Skill, SkillCategory } from "@/lib/types";

const ORDER: SkillCategory[] = ["BACKEND", "CLOUD_DEVOPS", "SECURITY", "DATA", "AI", "FRONTEND"];
const FALLBACK: Record<SkillCategory, ReactNode> = {
  BACKEND: <Server />, CLOUD_DEVOPS: <Cloud />, SECURITY: <ShieldCheck />, DATA: <Database />, AI: <BrainCircuit />, FRONTEND: <Code2 />,
};

/**
 * Stack como un archivo stack.json (lo que un dev reconoce al instante) + un muro de íconos.
 * Cada ícono lleva el color de su marca (los negros usan el color del texto) y la etiqueta aparece al pasar el cursor o con foco.
 */
export async function StackSection({ skills }: { skills: Skill[] }) {
  const t = await getTranslations("stack");
  if (!skills.length) return <EmptyState icon={<Layers />} title={t("title")} />;
  const groups = ORDER.map((c) => ({ c, items: skills.filter((s) => s.category === c) })).filter((g) => g.items.length);
  const json = JSON.stringify(Object.fromEntries(groups.map((g) => [g.c.toLowerCase(), g.items.map((s) => s.name)])), null, 2);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Archivo stack.json */}
      <figure className="reveal card m-0 self-start overflow-hidden lg:col-span-7">
        <figcaption className="flex items-center justify-between border-b border-line bg-chrome/60 py-2 pr-2 pl-4">
          <span className="font-mono text-xs text-muted">stack.json</span>
          <CopyButton text={json} label={t("copy")} />
        </figcaption>
        <pre className="m-0 overflow-x-auto p-5 font-mono text-[13px] leading-6 md:text-sm md:leading-7">
          <code>
            <Line n={1}><P>{"{"}</P></Line>
            {groups.map((g, gi) => (
              <Line key={g.c} n={gi + 2}>
                {"  "}<span className="json-key">&quot;{g.c.toLowerCase()}&quot;</span><P>: [</P>
                {g.items.map((s, i) => (
                  <span key={s.name}><span className="json-str">&quot;{s.name}&quot;</span>{i < g.items.length - 1 && <P>, </P>}</span>
                ))}
                <P>]{gi < groups.length - 1 ? "," : ""}</P>
              </Line>
            ))}
            <Line n={groups.length + 2}><P>{"}"}</P></Line>
          </code>
        </pre>
      </figure>

      {/* Muro de íconos */}
      <ul aria-label={t("icons")} className="reveal grid grid-cols-4 content-start gap-3 sm:grid-cols-6 lg:col-span-5 lg:grid-cols-5">
        {skills.map((s) => {
          const icon = techIcon(s.name, s.icon);
          const style = icon && !isTooDark(icon.hex) ? ({ "--brand": `#${icon.hex}` } as CSSProperties) : undefined;
          return (
            <li key={s.name} style={style} tabIndex={0}
              className="group relative grid aspect-square place-items-center rounded-[var(--radius-md)] border border-line bg-surface text-[var(--brand,var(--fg))] transition-[border-color,transform,background-color] duration-300 hover:z-10 hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--brand,var(--primary))_55%,transparent)] hover:bg-surface-2 focus-visible:z-10">
              {icon ? (
                <svg viewBox="0 0 24 24" className="h-7 w-7 transition-transform duration-300 group-hover:scale-110" fill="currentColor" role="img" aria-label={s.name}><path d={icon.path} /></svg>
              ) : (
                <span className="text-muted [&>svg]:h-7 [&>svg]:w-7" role="img" aria-label={s.name}>{FALLBACK[s.category]}</span>
              )}
              <span className="pointer-events-none absolute -bottom-2 left-1/2 z-10 -translate-x-1/2 translate-y-full whitespace-nowrap rounded-md border border-line bg-chrome px-2 py-1 font-mono text-[11px] text-fg opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true">
                {s.name}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Line({ n, children }: { n: number; children: ReactNode }) {
  return (
    <span className="block whitespace-pre">
      <span className="mr-5 inline-block w-4 text-right text-muted/50 select-none" aria-hidden="true">{n}</span>
      {children}
    </span>
  );
}

function P({ children }: { children: ReactNode }) {
  return <span className="json-punct">{children}</span>;
}
