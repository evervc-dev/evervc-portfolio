"use client";
import { Award, Briefcase, FolderGit2, Layers, UserRound } from "lucide-react";
import { useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import { PageTitle } from "@/features/admin/admin-shell";
import { ResourceManager } from "@/features/admin/resource-manager";

type Tab = "projects" | "skills" | "experiences" | "certifications" | "profile";
const es = (v: unknown) => ((v as Record<string, string>) ?? {}).es ?? "";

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
      {tab === "skills" && (
        <ResourceManager key="s" path="skills" title="Stack" icon={<Layers />}
          describe={(r) => ({ primary: String(r.name), secondary: `Nivel ${r.level}/5`, badge: String(r.category) })}
          defaults={{ name: "", category: "BACKEND", level: 3, displayOrder: 0 }}
          fields={[
            { key: "name", label: "Nombre", type: "text", required: true },
            { key: "category", label: "Categoría", type: "select", options: ["BACKEND", "CLOUD_DEVOPS", "SECURITY", "FRONTEND", "DATA", "AI"] },
            { key: "level", label: "Nivel (1-5)", type: "number" },
            { key: "icon", label: "Icono", type: "text" },
            { key: "displayOrder", label: "Orden", type: "number" },
          ]} />
      )}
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
          describe={(r) => ({ primary: String(r.fullName), secondary: es(r.headline) })}
          defaults={{}}
          fields={[
            { key: "fullName", label: "Nombre", type: "text" },
            { key: "headline", label: "Titular (hero)", type: "localized" },
            { key: "bio", label: "Bio", type: "localized", multiline: true },
            { key: "location", label: "Ubicación", type: "text" },
            { key: "contactEmail", label: "Correo de contacto", type: "text" },
            { key: "avatarUrl", label: "Avatar (URL)", type: "url" },
            { key: "cvUrls", label: "CV (URL PDF por idioma)", type: "localized" },
            { key: "availableForWork", label: "Disponible para proyectos", type: "toggle" },
          ]} />
      )}
    </>
  );
}
