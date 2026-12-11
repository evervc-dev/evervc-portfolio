import { MarkdownAsync } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypePrettyCode from "rehype-pretty-code";
import type { Element, Root } from "hast";
import { Mermaid } from "./mermaid";

/** Convierte ```mermaid en <div data-mermaid> antes del resaltado, para dibujarlo en el cliente. */
function rehypeMermaid() {
  return (tree: Root) => {
    const visit = (node: Root | Element) => {
      node.children.forEach((child, i) => {
        if (child.type !== "element") return;
        const code = child.tagName === "pre" ? child.children.find((c): c is Element => c.type === "element" && c.tagName === "code") : undefined;
        const classes = (code?.properties?.className as string[] | undefined) ?? [];
        if (code && classes.includes("language-mermaid")) {
          const text = code.children.map((c) => ("value" in c ? c.value : "")).join("");
          node.children[i] = { type: "element", tagName: "div", properties: { dataMermaid: text }, children: [] };
        } else {
          visit(child);
        }
      });
    };
    visit(tree);
  };
}

const schema = {
  ...defaultSchema,
  attributes: { ...defaultSchema.attributes, code: [...(defaultSchema.attributes?.code ?? []), ["className", /^language-./]] },
};

/**
 * Pipeline seguro: Markdown → HTML sanitizado (rehype-sanitize, sin HTML crudo) → slugs para la TOC
 * → mermaid → resaltado shiki con tema dual. El sanitizado va PRIMERO: nada del autor llega sin filtrar.
 */
export async function Markdown({ source }: { source: string }) {
  return (
    <MarkdownAsync
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[
        [rehypeSanitize, schema],
        rehypeMermaid,
        rehypeSlug,
        [rehypePrettyCode, { theme: { light: "github-light", dark: "github-dark-dimmed" }, keepBackground: false }],
      ]}
      components={{
        div: ({ node, ...props }) => {
          const chart = node?.properties?.dataMermaid;
          return typeof chart === "string" ? <Mermaid chart={chart} /> : <div {...props} />;
        },
        a: ({ node: _n, href, ...props }) => {
          const external = href?.startsWith("http");
          return <a href={href} {...props} {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})} />;
        },
        img: ({ node: _n, alt, ...props }) => (
          // eslint-disable-next-line @next/next/no-img-element -- imágenes de MinIO con dimensiones desconocidas
          <img alt={alt ?? ""} loading="lazy" decoding="async" className="rounded-[var(--radius-md)] border border-line" {...props} />
        ),
      }}
    >
      {source}
    </MarkdownAsync>
  );
}
