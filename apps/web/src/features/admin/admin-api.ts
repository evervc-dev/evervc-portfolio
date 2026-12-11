"use client";
import { env } from "@/lib/env";

export class ApiError extends Error {
  constructor(public status: number, message: string, public body?: unknown) { super(message); }
}

/**
 * Cliente del panel: cookie HttpOnly (credentials: include) + cabecera anti-CSRF obligatoria en mutaciones.
 * Un 401 lleva al login.
 */
export async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  const res = await fetch(`${env.publicApiUrl}/api/v1${path}`, {
    ...init,
    credentials: "include",
    headers: { "X-Evervc-Admin": "1", ...(isForm ? {} : { "Content-Type": "application/json" }), ...init.headers },
  });
  if (res.status === 401 && typeof window !== "undefined" && !window.location.pathname.startsWith("/admin/login")) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- fuera de React: recarga completa a propósito para limpiar la caché del panel
    window.location.assign(`${window.location.origin}/admin/login`);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null) as { detail?: string; error?: string } | null;
    throw new ApiError(res.status, body?.detail ?? body?.error ?? `Error ${res.status}`, body);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

export const json = (data: unknown) => JSON.stringify(data);

export type PostStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export interface AdminPost {
  id: string; slug: string; locale: "es" | "en"; translationKey: string; title: string; excerpt: string; seoDescription: string | null;
  contentMd: string; coverImageUrl: string | null; status: PostStatus; readingTimeMin: number; publishedAt: string | null; updatedAt: string; tags: string[];
}
export interface Dashboard {
  publishedPosts: number; views: number; failedLogins: number;
  topPosts: { slug: string; locale: string; title: string; views: number }[];
  topQuestions: { question: string; times: number; answered: boolean }[];
  unanswered: { question: string; times: number }[];
  chatsPerDay: { day: string; count: number }[];
  recentLogins: { email: string; success: boolean; stage: string; reason: string; at: string }[];
}
