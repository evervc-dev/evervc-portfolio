"use client";
import { useQuery } from "@tanstack/react-query";
import { Award, Briefcase, FolderGit2, FolderTree, Layers, UserRound } from "lucide-react";
import { useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import { PageTitle } from "@/features/admin/admin-shell";
import { adminFetch } from "@/features/admin/admin-api";
import { ResourceManager } from "@/features/admin/resource-manager";

type Tab = "projects" | "skills" | "experiences" | "certifications" | "profile";
const es = (v: unknown) => ((v as Record<string, string>) ?? {}).es ?? "";

type Category = { id: string; name: string; displayOrder: number };

/** Stack: primero los grupos (claves de stack.json, en orden) y debajo las tecnologías de cada grupo. */
function StackAdmin() {
  const cats = useQuery({ queryKey: ["admin", "skill-categories"], queryFn: () => adminFetch<Category[]>("/admin/portfolio/skill-categories") });
  const list = cats.data ?? [];
  const nameOf = (id: unknown) => list.find((c) => c.id === id)?.name ?? "—";
  return (
    <div className="space-y-10">
      <section aria-labelledby="cats-title" className="space-y-3">
        <div>
          <h2 id="cats-title" className="font-semibold">Categorías</h2>
          <p className="text-sm text-muted">Son las claves de <code className="font-mono">stack.json</code> en la portada, en este orden (p. ej. lenguajes, frameworks, bases_de_datos). Solo se borra una categoría vacía.</p>
        </div>
        <ResourceManager key="sc" path="skill-categories" title="Categoría" icon={<FolderTree />}
          describe={(r) => ({ primary: String(r.name), secondary: `Orden ${r.displayOrder}` })}
          defaults={{ name: "", displayOrder: (list.at(-1)?.displayOrder ?? 0) + 1 }}
          fields={[
            { key: "name", label: "Nombre", type: "text", required: true, hint: "Corto y en minúsculas se lee mejor como clave JSON: lenguajes, frameworks, devops." },
            { key: "displayOrder", label: "Orden", type: "number", hint: "Menor = más arriba." },
          ]} />
      </section>

      <section aria-labelledby="skills-title" className="space-y-3">
        <h2 id="skills-title" className="font-semibold">Tecnologías</h2>
        <ResourceManager key="s" path="skills" title="Tecnología" icon={<Layers />}
          describe={(r) => ({ primary: String(r.name), secondary: `Nivel ${r.level}/5 · orden ${r.displayOrder}`, badge: nameOf(r.categoryId) })}
          defaults={{ name: "", categoryId: list[0]?.id ?? "", level: 3, displayOrder: 0 }}
          fields={[
            { key: "name", label: "Nombre", type: "text", required: true },
            { key: "categoryId", label: "Categoría", type: "select", options: list.map((c) => ({ value: c.id, label: c.name })) },
            { key: "level", label: "Nivel (1-5)", type: "number" },
            { key: "icon", label: "Icono (slug de simpleicons.org; vacío = se deduce del nombre)", type: "text" },
            { key: "displayOrder", label: "Orden dentro de la categoría", type: "number" },
          ]} />
      </section>
    </div>
  );
}

export default function PortfolioAdmin() {
  const [tab, setTab] = useState<Tab>("projects");
  return (
    <>
      <PageTitle title="Portafolio" subtitle="Los proyectos publicados se indexan para el asistente IA." />
      <Segmented label="Sección" value={tab} onChange={setTab} className="mb-8"
        options={[{ value: "projects", label: "Proyectos" }, { value: "skills", label: "Stack" }, { value: "experiences", label: "Experiencia" }, { value: "certifications", label: "Certificaciones" }, { value: "profile", label: "Perfil" }]} />

      {tab === "projects" && (
        <ResourceManager key="p" path="projects" title="Proyectos" icon={<FolderGit2 />}
          describe={(r) => ({ primary: es(r.title), secondary: (r.techStack as string[] | undefined)?.join(" · "), badge: String(r.status ?? "") })}
          defaults={{ title: {}, summary: {}, techStack: [], category: "Backend", featured: false, displayOrder: 0, status: "DRAFT" }}
          fields={[
            { key: "title", label: "Título", type: "localized", required: true },
            { key: "slug", label: "Slug (opcional)", type: "text" },
            { key: "summary", label: "Resumen", type: "localized", multiline: true },
            { key: "architectureMd", label: "Arquitectura (Markdown)", type: "localized", multiline: true },
            { key: "challengesMd", label: "Retos resueltos (Markdown)", type: "localized", multiline: true },
            { key: "techStack", label: "Stack", type: "list" },
            { key: "category", label: "Categoría", type: "text", required: true },
            { key: "repoUrl", label: "Repositorio", type: "url" },
            { key: "liveUrl", label: "Demo", type: "url" },
            { key: "healthUrl", label: "Healthcheck (estado en vivo)", type: "url" },
            { key: "coverImageUrl", label: "Portada (URL)", type: "url" },
            { key: "displayOrder", label: "Orden", type: "number" },
            { key: "featured", label: "Destacado en la portada", type: "toggle" },
            { key: "status", label: "Estado", type: "select", options: ["DRAFT", "PUBLISHED", "ARCHIVED"] },
          ]} />
      )}
      {tab === "skills" && <StackAdmin />}
      {tab === "experiences" && (
        <ResourceManager key="e" path="experiences" title="Experiencia" icon={<Briefcase />}
          describe={(r) => ({ primary: `${es(r.role)} · ${r.company}`, secondary: `${r.startDate} → ${r.endDate ?? "actual"}` })}
          defaults={{ company: "", role: {}, description: {}, tech: [], displayOrder: 0 }}
          fields={[
            { key: "company", label: "Empresa", type: "text", required: true },
            { key: "role", label: "Rol", type: "localized" },
            { key: "description", label: "Descripción", type: "localized", multiline: true },
            { key: "startDate", label: "Inicio", type: "date" },
            { key: "endDate", label: "Fin (vacío = actual)", type: "date" },
            { key: "location", label: "Ubicación", type: "text" },
            { key: "tech", label: "Tecnologías", type: "list" },
            { key: "displayOrder", label: "Orden", type: "number" },
          ]} />
      )}
      {tab === "certifications" && (
        <ResourceManager key="c" path="certifications" title="Certificaciones" icon={<Award />}
          describe={(r) => ({ primary: String(r.name), secondary: String(r.issuer) })}
          defaults={{ name: "", issuer: "", displayOrder: 0 }}
          fields={[
            { key: "name", label: "Nombre", type: "text", required: true },
            { key: "issuer", label: "Emisor", type: "text", required: true },
            { key: "issuedOn", label: "Fecha", type: "date" },
            { key: "credentialUrl", label: "URL de la credencial", type: "url" },
            { key: "displayOrder", label: "Orden", type: "number" },
          ]} />
      )}
      {tab === "profile" && (
        <ResourceManager key="pr" path="profile" single title="Perfil" icon={<UserRound />}
          describe={(r) => ({ primary: String(r.fullName), secondary: es(r.role) || es(r.headline) })}
          defaults={{}}
          fields={[
            { key: "fullName", label: "Nombre completo", type: "text" },
            { key: "role", label: "Puesto", type: "localized", placeholder: "Desarrollador Full Stack & DevOps Jr", hint: "Corto: aparece junto a tu nombre, en la vista previa al compartir y en buscadores." },
            { key: "avatarUrl", label: "Foto", type: "upload", accept: "image", folder: "profile", hint: "Retrato vertical (4:5) con fondo sobrio. JPG/PNG/WebP, máx. 8 MB." },
            { key: "headline", label: "Titular (hero)", type: "localized", hint: "La frase grande de la portada." },
            { key: "bio", label: "Bio corta (hero)", type: "localized", multiline: true, rows: 3, hint: "1–2 líneas bajo el titular." },
            { key: "about", label: "Sobre mí", type: "localized", multiline: true, rows: 8, hint: "Tu historia en primera persona. Separa párrafos con una línea en blanco." },
            { key: "highlights", label: "Datos destacados", type: "localized", multiline: true, rows: 5, placeholder: "20 | personas coordinadas en un equipo\n8 | certificaciones", hint: "Una línea por dato: «valor | etiqueta». Máximo 6." },
            { key: "location", label: "Ubicación", type: "text" },
            { key: "contactEmail", label: "Correo de contacto", type: "text" },
            { key: "cvUrls", label: "CV (PDF)", type: "upload", accept: "pdf", folder: "cv", localized: true, hint: "Se descarga desde «Sobre mí» y Contacto. Revisa que no tenga datos de terceros (p. ej. referencias)." },
            { key: "socials", label: "Redes", type: "socials", hint: "Deja vacías las que no uses." },
            { key: "availableForWork", label: "Disponible para proyectos", type: "toggle", hint: "Muestra la insignia verde en la portada." },
          ]} />
      )}
    </>
  );
}
