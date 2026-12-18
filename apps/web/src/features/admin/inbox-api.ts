import { useQuery } from "@tanstack/react-query";
import { adminFetch } from "./admin-api";

export type ContactMessage = { id: string; name: string; email: string; reason: "JOB" | "FREELANCE" | "COLLAB" | "OTHER"; message: string; createdAt: string; readAt: string | null };
export type AdminRecommendation = {
  id: string; authorName: string; authorTitle: string | null; authorOrg: string | null; relationship: string; quote: Record<string, string>;
  sourceUrl: string | null; authorEmail: string | null; origin: "MANUAL" | "INVITE"; status: "PENDING" | "APPROVED"; submittedAt: string | null; visible: boolean;
};
export type Invite = { id: string; recipientName: string; message: string | null; createdAt: string; expiresAt: string; usedAt: string | null; state: "ACTIVE" | "USED" | "EXPIRED" };

export const REASON_LABEL: Record<ContactMessage["reason"], string> = { JOB: "Empleo", FREELANCE: "Freelance", COLLAB: "Colaboración", OTHER: "Otro" };

export const useMessages = () => useQuery({ queryKey: ["admin", "contact"], queryFn: () => adminFetch<ContactMessage[]>("/admin/contact") });
export const useRecommendations = () => useQuery({ queryKey: ["admin", "recommendations"], queryFn: () => adminFetch<AdminRecommendation[]>("/admin/portfolio/recommendations") });
export const useInvites = () => useQuery({ queryKey: ["admin", "recommendation-invites"], queryFn: () => adminFetch<Invite[]>("/admin/portfolio/recommendation-invites") });

/** Pendientes de la bandeja: mensajes sin leer + recomendaciones por revisar (para el contador del menú). */
export function useInboxCount() {
  const m = useMessages();
  const r = useRecommendations();
  return (m.data?.filter((x) => !x.readAt).length ?? 0) + (r.data?.filter((x) => x.status === "PENDING").length ?? 0);
}

/** Enlace público de una invitación (el token solo se conoce al crearla). */
export const inviteUrl = (site: string, token: string) => `${site.replace(/\/$/, "")}/es/recommend/${token}`;
