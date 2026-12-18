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
            { key: "name", label: "Nombre", type: "text", required: true, maxLength: 40, placeholder: "frameworks", hint: "Corto y en minúsculas se lee mejor como clave JSON: lenguajes, frameworks, devops. No puede repetirse." },
            { key: "displayOrder", label: "Orden", type: "number", hint: "0 o más. Menor = más arriba." },
          ]} />
      </section>

      <section aria-labelledby="skills-title" className="space-y-3">
        <h2 id="skills-title" className="font-semibold">Tecnologías</h2>
        <ResourceManager key="s" path="skills" title="Tecnología" icon={<Layers />}
          describe={(r) => ({ primary: String(r.name), secondary: `Nivel ${r.level}/5 · orden ${r.displayOrder}`, badge: nameOf(r.categoryId) })}
          defaults={{ name: "", categoryId: list[0]?.id ?? "", level: 3, displayOrder: 0 }}
          fields={[
            { key: "name", label: "Nombre", type: "text", required: true, maxLength: 80, placeholder: "Spring Boot" },
            { key: "categoryId", label: "Categoría", type: "select", required: true, options: list.map((c) => ({ value: c.id, label: c.name })), hint: list.length ? undefined : "Primero crea una categoría arriba." },
            { key: "level", label: "Nivel", type: "number", min: 1, max: 5, hint: "De 1 (básico) a 5 (experto)." },
            { key: "icon", label: "Icono", type: "text", maxLength: 80, placeholder: "springboot", hint: <>Slug de <a href="https://simpleicons.org" target="_blank" rel="noreferrer" className="text-primary hover:underline">simpleicons.org</a> (lo que aparece en la URL del icono). Vacío = se deduce del nombre.</> },
            { key: "displayOrder", label: "Orden dentro de la categoría", type: "number", hint: "0 o más. Menor = más arriba." },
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
          defaults={{ title: {}, summary: {}, techStack: [], repositories: [], gallery: [], category: "Backend", featured: false, displayOrder: 0, status: "DRAFT" }}
          fields={[
            { key: "title", label: "Título", type: "localized", required: true, maxLength: 120 },
            { key: "slug", label: "Slug", type: "text", maxLength: 140, placeholder: "mi-proyecto", hint: "Parte final de la URL (/projects/mi-proyecto). Vacío = se genera del título. Se normaliza a minúsculas, números y guiones, y no puede repetirse." },
            { key: "summary", label: "Resumen", type: "localized", required: true, multiline: true, rows: 3, hint: "1–2 frases: qué es y qué problema resuelve. Se ve en la tarjeta del proyecto." },
            { key: "architectureMd", label: "Arquitectura", type: "localized", multiline: true, hint: "Markdown: ## subtítulos, - listas, `código` y ```bloques```. Cómo está construido y por qué." },
            { key: "challengesMd", label: "Retos resueltos", type: "localized", multiline: true, hint: "Markdown. Problemas concretos y cómo los resolviste." },
            { key: "techStack", label: "Stack", type: "list", placeholder: "Java, Spring Boot, PostgreSQL", hint: "Separado por comas. Se muestran como etiquetas en este orden." },
            { key: "category", label: "Categoría", type: "text", required: true, maxLength: 40, placeholder: "Backend", hint: "Agrupa los proyectos en la página /projects (p. ej. Backend, Full Stack, DevOps)." },
            { key: "repositories", label: "Repositorios", type: "links", max: 6, labelPlaceholder: "Repositorio Backend", addLabel: "Añadir repositorio",
              hint: "Uno o varios (p. ej. «Repositorio Backend», «Repositorio Frontend», «Documentación»). Nombre vacío = «Código». Con varios, la web muestra un botón «Repositorios» con la lista. Usa las flechas para ordenarlos." },
            { key: "liveUrl", label: "Demo", type: "url", maxLength: 500 },
            { key: "healthUrl", label: "Healthcheck (estado en vivo)", type: "url", maxLength: 500, placeholder: "https://api.ejemplo.com/actuator/health", hint: "URL pública que responda 200 si el sistema funciona. La API la consulta y muestra «en línea» en la tarjeta. Vacío = sin indicador." },
            { key: "coverImageUrl", label: "Portada", type: "upload", accept: "image", folder: "covers", hint: "Imagen principal: la de las tarjetas y la grande de la galería. Horizontal (16:9), JPG/PNG/WebP, máx. 8 MB. Una captura de la página principal funciona bien." },
            { key: "gallery", label: "Galería", type: "gallery", max: 12, folder: "gallery",
              hint: "Opcional: más pantallas relevantes (panel, móvil, flujo clave…), en el orden en que quieres mostrarlas tras la portada. En la web se ven en mosaico y se recorren en el visor con ← →." },
            { key: "displayOrder", label: "Orden", type: "number", hint: "0 o más. Menor = más arriba." },
            { key: "featured", label: "Destacado en la portada", type: "toggle", hint: "Aparece en la sección Proyectos del inicio (el primero, en grande)." },
            { key: "status", label: "Estado", type: "select", required: true, options: [{ value: "DRAFT", label: "Borrador (DRAFT)" }, { value: "PUBLISHED", label: "Publicado (PUBLISHED)" }, { value: "ARCHIVED", label: "Archivado (ARCHIVED)" }], hint: "Solo los publicados se ven en la web y los conoce el asistente IA." },
          ]} />
      )}
      {tab === "skills" && <StackAdmin />}
      {tab === "experiences" && (
        <ResourceManager key="e" path="experiences" title="Experiencia" icon={<Briefcase />}
          describe={(r) => ({ primary: `${es(r.role)} · ${r.company}`, secondary: `${r.startDate} → ${r.endDate ?? "actual"}` })}
          defaults={{ company: "", role: {}, description: {}, tech: [], displayOrder: 0 }}
          fields={[
            { key: "company", label: "Empresa", type: "text", required: true, maxLength: 120 },
            { key: "role", label: "Rol", type: "localized", required: true, maxLength: 120, placeholder: "Desarrollador Backend" },
            { key: "description", label: "Descripción", type: "localized", multiline: true, rows: 4, hint: "Qué hiciste y qué lograste, en 2–4 frases. Se muestra bajo el puesto." },
            { key: "startDate", label: "Inicio", type: "date", required: true },
            { key: "endDate", label: "Fin", type: "date", after: "startDate", hint: "Vacío = trabajo actual (se muestra «Presente»)." },
            { key: "location", label: "Ubicación", type: "text", maxLength: 120, placeholder: "San Salvador · Remoto" },
            { key: "tech", label: "Tecnologías", type: "list" },
            { key: "displayOrder", label: "Orden", type: "number", hint: "0 o más. Menor = más arriba (pon 0 en la más reciente)." },
          ]} />
      )}
      {tab === "certifications" && (
        <ResourceManager key="c" path="certifications" title="Certificaciones" icon={<Award />}
          describe={(r) => ({ primary: String(r.name), secondary: String(r.issuer) })}
          defaults={{ name: "", issuer: "", displayOrder: 0 }}
          fields={[
            { key: "name", label: "Nombre", type: "text", required: true, maxLength: 160, placeholder: "AWS Certified Cloud Practitioner" },
            { key: "issuer", label: "Emisor", type: "text", required: true, maxLength: 120, placeholder: "Amazon Web Services" },
            { key: "issuedOn", label: "Fecha de emisión", type: "date" },
            { key: "credentialUrl", label: "URL de la credencial", type: "url", maxLength: 500, hint: "Enlace de verificación (Credly, Coursera…). Aparece como «Ver credencial»." },
            { key: "credentialId", label: "ID de la credencial", type: "text", maxLength: 120, placeholder: "UC-1a2b3c4d",
              hint: "Opcional. Úsalo cuando el enlace lleva a una página donde hay que escribir el ID: se muestra junto a «Ver credencial» con un botón para copiarlo." },
            { key: "displayOrder", label: "Orden", type: "number", hint: "0 o más. Menor = más arriba." },
          ]} />
      )}
      {tab === "profile" && (
        <ResourceManager key="pr" path="profile" single title="Perfil" icon={<UserRound />}
          describe={(r) => ({ primary: String(r.fullName), secondary: es(r.role) || es(r.headline) })}
          defaults={{}}
          fields={[
            { key: "fullName", label: "Nombre completo", type: "text", required: true, maxLength: 120 },
            { key: "role", label: "Puesto", type: "localized", placeholder: "Desarrollador Full Stack & DevOps Jr", hint: "Corto: aparece junto a tu nombre, en la vista previa al compartir y en buscadores." },
            { key: "avatarUrl", label: "Foto", type: "upload", accept: "image", folder: "profile", hint: "Retrato vertical (4:5) con fondo sobrio. JPG/PNG/WebP, máx. 8 MB." },
            { key: "headline", label: "Titular (hero)", type: "localized", required: true, hint: "La frase grande de la portada." },
            { key: "bio", label: "Bio corta (hero)", type: "localized", multiline: true, rows: 3, hint: "1–2 líneas bajo el titular." },
            { key: "about", label: "Sobre mí", type: "localized", multiline: true, rows: 8, hint: "Tu historia en primera persona. Separa párrafos con una línea en blanco." },
            { key: "highlights", label: "Datos destacados", type: "localized", multiline: true, rows: 5, placeholder: "20 | personas coordinadas en un equipo\n8 | certificaciones", hint: "Una línea por dato: «valor | etiqueta». Máximo 6." },
            { key: "location", label: "Ubicación", type: "text", maxLength: 120 },
            { key: "contactEmail", label: "Correo de contacto", type: "text", format: "email", maxLength: 254, hint: "Público: se usa en el botón «Escríbeme» de Contacto." },
            { key: "cvUrls", label: "CV (PDF)", type: "upload", accept: "pdf", folder: "cv", localized: true, hint: "Se descarga desde «Sobre mí» y Contacto. Revisa que no tenga datos de terceros (p. ej. referencias)." },
            { key: "socials", label: "Redes", type: "socials", hint: "URL completa del perfil (https://…). Deja vacías las que no uses." },
            { key: "availableForWork", label: "Disponible para proyectos", type: "toggle", hint: "Muestra la insignia verde en la portada." },
          ]} />
      )}
    </>
  );
}
