export type HealthState = "UP" | "DEGRADED" | "DOWN" | "UNKNOWN";
export interface Health { state: HealthState; latencyMs: number; checkedAt: string | null }

export interface ProjectCard {
  slug: string; title: string; summary: string; coverImageUrl: string | null; techStack: string[];
  category: string; featured: boolean; repoUrl: string | null; liveUrl: string | null; health: Health;
}
export interface ProjectDetail extends Omit<ProjectCard, "featured" | "repoUrl"> {
  architectureMd: string; challengesMd: string; updatedAt: string;
  /** Imágenes además de la portada; caption vacío = sin pie. */
  gallery: { url: string; caption: string }[];
  /** label vacío = «Código». */
  repositories: { label: string; url: string }[];
  /** Tu participación: vacíos/null = no se indica. endedOn null con startedOn = sigue en curso. */
  myRole: string; contributionMd: string; teamSize: number | null; startedOn: string | null; endedOn: string | null;
  stage: ProjectStage | null;
}
export type ProjectStage = "IN_PROGRESS" | "COMPLETED" | "MAINTAINED" | "PAUSED";
/** `category` es el nombre del grupo editable en el panel ("lenguajes", "frameworks"…); la API ya las entrega en orden. */
export interface Skill { name: string; category: string; icon: string | null }
export type ExperienceKind = "JOB" | "INTERNSHIP" | "FREELANCE" | "ACADEMIC" | "VOLUNTEER";
export interface Experience { company: string; role: string; description: string; startDate: string; endDate: string | null; location: string | null; tech: string[]; kind: ExperienceKind }
export interface Education { institution: string; degree: string; description: string; startDate: string; endDate: string | null; location: string | null }
export type Relationship = "TEACHER" | "MANAGER" | "COLLEAGUE" | "CLASSMATE" | "CLIENT" | "OTHER";
export interface Recommendation {
  authorName: string; authorTitle: string | null; authorOrg: string | null; relationship: Relationship;
  quote: string; avatarUrl: string | null; sourceUrl: string | null; givenOn: string | null;
  /** La cita se muestra traducida, no con las palabras exactas de su autor. */
  translated: boolean;
}
export interface Certification { name: string; issuer: string; issuedOn: string | null; credentialUrl: string | null; credentialId?: string | null }
export interface Profile {
  fullName: string; headline: string; bio: string; location: string | null; contactEmail: string | null;
  avatarUrl: string | null; cvUrl: string; socials: Record<string, string>; availableForWork: boolean;
  /** Puesto corto, texto de "Sobre mí" (párrafos separados por línea en blanco) y datos destacados. */
  role: string; about: string; highlights: { value: string; label: string }[];
  languages: { name: string; level: string }[];
}
export interface Portfolio {
  profile: Profile; skills: Skill[]; experience: Experience[]; certifications: Certification[]; featuredProjects: ProjectCard[];
  education: Education[]; recommendations: Recommendation[];
}

export interface Tag { slug: string; name: string }
export interface PostCard { slug: string; locale: string; title: string; excerpt: string; coverImageUrl: string | null; readingTimeMin: number; publishedAt: string; tags: Tag[] }
export interface PostDetail extends PostCard { seoDescription: string | null; contentMd: string; updatedAt: string; translations: Record<string, string>; related: PostCard[] }
export interface Page<T> { items: T[]; page: number; size: number; total: number; totalPages: number }
export interface Reactions { counts: Record<string, number>; mine: string[]; views: number }

export interface ChatSource { type: "POST" | "PROJECT" | "PROFILE" | "EXPERIENCE" | "CERTIFICATION" | "SKILLS" | "EDUCATION" | "RECOMMENDATION"; slug: string; title: string; url: string }

/** Ajustes del sitio ya localizados. null = sin personalizar: la web usa su texto por defecto. */
export interface SiteSettings {
  availableLabel: string | null;
  unavailableLabel: string | null;
  sections: { key: string; visible: boolean }[];
  texts: Partial<Record<string, { title: string | null; subtitle: string | null }>>;
  siteName: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  footerBuilt: string | null;
  sourceUrl: string | null;
  privacyMd: string | null;
  /** "auto", el id de un efecto o null = ninguno. */
  seasonalEffect: string | null;
  /** Hay asistente de IA (AI_ENABLED en la API). */
  ai: boolean;
}
