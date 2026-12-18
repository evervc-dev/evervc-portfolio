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
}
/** `category` es el nombre del grupo editable en el panel ("lenguajes", "frameworks"…); la API ya las entrega en orden. */
export interface Skill { name: string; category: string; level: number; icon: string | null }
export interface Experience { company: string; role: string; description: string; startDate: string; endDate: string | null; location: string | null; tech: string[] }
export interface Certification { name: string; issuer: string; issuedOn: string | null; credentialUrl: string | null; credentialId?: string | null }
export interface Profile {
  fullName: string; headline: string; bio: string; location: string | null; contactEmail: string | null;
  avatarUrl: string | null; cvUrl: string; socials: Record<string, string>; availableForWork: boolean;
  /** Puesto corto, texto de "Sobre mí" (párrafos separados por línea en blanco) y datos destacados. */
  role: string; about: string; highlights: { value: string; label: string }[];
}
export interface Portfolio { profile: Profile; skills: Skill[]; experience: Experience[]; certifications: Certification[]; featuredProjects: ProjectCard[] }

export interface Tag { slug: string; name: string }
export interface PostCard { slug: string; locale: string; title: string; excerpt: string; coverImageUrl: string | null; readingTimeMin: number; publishedAt: string; tags: Tag[] }
export interface PostDetail extends PostCard { seoDescription: string | null; contentMd: string; updatedAt: string; translations: Record<string, string>; related: PostCard[] }
export interface Page<T> { items: T[]; page: number; size: number; total: number; totalPages: number }
export interface Reactions { counts: Record<string, number>; mine: string[]; views: number }

export interface ChatSource { type: "POST" | "PROJECT" | "PROFILE" | "EXPERIENCE" | "CERTIFICATION" | "SKILLS"; slug: string; title: string; url: string }
