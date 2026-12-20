"use client";
import { useQuery } from "@tanstack/react-query";
import { hasAi } from "@/lib/site";
import { adminFetch } from "./admin-api";

/** ¿Está la IA encendida en la API (AI_ENABLED)? undefined mientras se averigua: no muestres ni lances nada aún. */
export function useAi(): boolean | undefined {
  const q = useQuery({ queryKey: ["ai-enabled"], queryFn: async () => hasAi(await adminFetch<{ ai?: boolean }>("/public/site")), staleTime: Infinity });
  return q.isError ? true : q.data;
}
