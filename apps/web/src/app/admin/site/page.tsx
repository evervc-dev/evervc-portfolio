"use client";
import { Settings2 } from "lucide-react";
import { Suspense } from "react";
import { useAi } from "@/features/admin/use-ai";
import { PageTitle } from "@/features/admin/admin-shell";
import { ResourceManager, type Field, type FormSection } from "@/features/admin/resource-manager";
import { EFFECTS } from "@/features/seasonal/effects";
import { AUTO } from "@/features/seasonal/resolve";
import m from "@/messages/es.json";

const SECTIONS: FormSection[] = [
  { id: "home", title: "Portada", description: "Qué secciones se ven y en qué orden. Las que no tienen contenido no aparecen aunque estén activas." },
  { id: "texts", title: "Títulos de las secciones", description: "Vacío = el texto por defecto, que ves en gris." },
  { id: "contact", title: "Contacto" },
  { id: "seo", title: "Buscadores y redes", description: "Cómo aparece el sitio en Google y al compartir el enlace." },
  { id: "footer", title: "Pie de página" },
  { id: "assistant", title: "Asistente IA", description: "Cómo responde el chat a los visitantes." },
  { id: "privacy", title: "Privacidad", description: "El aviso de privacidad (/privacy), enlazado desde el pie y los formularios." },
];

const LABELS = { about: "Sobre mí", projects: "Proyectos", stack: "Stack", experience: "Experiencia y formación", recommendations: "Recomendaciones", blog: "Blog" };

/** Título de una sección, con el texto por defecto como ejemplo. */
const title = (k: keyof typeof LABELS & keyof typeof m, hint?: string): Field => ({
  key: `${k}Title`, section: "texts", label: LABELS[k], type: "localized", maxLength: 120, placeholder: (m[k] as { title: string }).title, hint,
});

/** "12-01" → "1 dic" */
const dayMonth = (d: string) => new Date(`2026-${d}T12:00:00`).toLocaleDateString("es", { day: "numeric", month: "short" });

const FIELDS: Field[] = [
  { key: "sections", section: "home", label: "Secciones", type: "order", labels: LABELS, hint: "Usa las flechas para ordenarlas y el interruptor para ocultarlas. Contacto va siempre al final." },
  { key: "availableLabel", section: "home", label: "Insignia «disponible»", type: "localized", maxLength: 60, placeholder: m.hero.available,
    hint: "Se ve junto a tu nombre si en Perfil está activado «Disponible». Ej.: «Abierto a empleo en San Salvador»." },
  { key: "unavailableLabel", section: "home", label: "Insignia «no disponible»", type: "localized", maxLength: 60, placeholder: m.hero.unavailable },
  { key: "seasonalEffect", section: "home", label: "Efecto de temporada", type: "select",
    options: [{ value: "", label: "Ninguno" }, { value: AUTO, label: "Automático, según la fecha" }, ...EFFECTS.map((e) => ({ value: e.id, label: `${e.label}, siempre` }))],
    hint: <>Cae detrás del contenido en todo el sitio, salvo en artículos. Automático: {EFFECTS.map((e) => `${e.label.toLowerCase()} del ${dayMonth(e.from)} al ${dayMonth(e.to)}`).join(" · ")}. El visitante puede pausarlo desde el pie.</> },

  title("about", "Escribe {name} donde quieras tu nombre."),
  title("projects"),
  title("stack"),
  title("experience"),
  title("recommendations"),
  title("blog"),
  { key: "blogSubtitle", section: "texts", label: "Blog · subtítulo", type: "localized", maxLength: 200, placeholder: m.blog.subtitle, hint: "Se ve en la página del blog y en su descripción para buscadores." },

  { key: "contactTitle", section: "contact", label: "Título", type: "localized", maxLength: 120, placeholder: m.contact.title },
  { key: "contactBody", section: "contact", label: "Texto", type: "localized", multiline: true, rows: 3, maxLength: 400, placeholder: m.contact.body },

  { key: "seoTitle", section: "seo", label: "Título", type: "localized", maxLength: 70, placeholder: "Tu nombre · tu puesto",
    hint: "La línea azul de Google y el título al compartir. Vacío = tu nombre y puesto del Perfil. Hasta 60–70 caracteres." },
  { key: "seoDescription", section: "seo", label: "Descripción", type: "localized", multiline: true, rows: 3, maxLength: 160, placeholder: "Tu bio corta del Perfil",
    hint: "El texto bajo el título en Google. Vacío = la bio corta del Perfil. 120–160 caracteres." },
  { key: "siteName", section: "seo", label: "Nombre del sitio", type: "text", maxLength: 60, placeholder: "evervc.dev", hint: "Aparece en la vista previa al compartir en redes." },

  { key: "footerBuilt", section: "footer", label: "Frase del pie", type: "localized", maxLength: 120, placeholder: m.footer.built },
  { key: "sourceUrl", section: "footer", label: "Enlace «Código fuente»", type: "url", maxLength: 500, placeholder: "https://github.com/evervc-dev/evervc-portfolio",
    hint: "El repositorio público del sitio. Vacío = el de por defecto." },

  { key: "assistantTone", section: "assistant", label: "Tono", type: "select",
    options: [{ value: "PROFESSIONAL", label: "Profesional y cercano (recomendado)" }, { value: "FRIENDLY", label: "Cercano y entusiasta" }, { value: "FORMAL", label: "Formal y sobrio" }] },
  { key: "assistantInstructions", section: "assistant", label: "Indicaciones extra", type: "textarea", maxLength: 600,
    placeholder: "Si preguntan por disponibilidad, indica que busco empleo presencial o híbrido en San Salvador.",
    hint: "Opcional, máx. 600 caracteres. Se añaden a sus reglas; nunca le permiten inventar datos ni salirse de tu portafolio." },

  { key: "privacyMd", section: "privacy", label: "Aviso de privacidad (Markdown)", type: "localized", multiline: true, rows: 14, maxLength: 20000,
    placeholder: "Vacío = el aviso por defecto, que ya describe cómo trata los datos este sitio.",
    hint: <>Déjalo vacío salvo que quieras otro texto: el de por defecto se mantiene al día con el código. Míralo en <a href="/es/privacy" target="_blank" rel="noopener" className="text-primary underline">/es/privacy</a>. Usa {"{name}"} y {"{email}"} para tu nombre y correo del Perfil.</> },
];

export default function SiteSettingsAdmin() {
  // Con la IA apagada su sección se oculta; lo que escribiste se conserva
  const ai = useAi();
  const shown = (x: string | undefined) => x !== "assistant" || ai !== false;
  // ResourceManager lee ?edit= con useSearchParams: necesita un Suspense para prerenderizar
  return (
    <>
      <PageTitle title="Ajustes del sitio" subtitle="Textos, secciones y buscadores. Lo que dejes vacío usa el texto por defecto." />
      <Suspense>
        <ResourceManager path="site" base="/admin" single title="Ajustes del sitio" singular="Ajustes" icon={<Settings2 />} sections={SECTIONS.filter((x) => shown(x.id))}
          describe={() => ({ primary: "Ajustes del sitio", secondary: `Portada, títulos, contacto, buscadores, pie${ai === false ? "" : ", asistente IA"} y privacidad` })}
          defaults={{}} fields={FIELDS.filter((f) => shown(f.section)).map((f) => (ai === false && f.key === "contactBody" ? { ...f, placeholder: m.contact.bodyNoAi } as Field : f))} />
      </Suspense>
    </>
  );
}
