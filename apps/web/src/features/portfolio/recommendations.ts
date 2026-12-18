import type { Recommendation } from "@/lib/types";

/** Iniciales para el avatar cuando no hay foto: "Ana María López" → "AL". */
export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const first = words[0]![0] ?? "";
  const last = words.length > 1 ? words.at(-1)![0] ?? "" : "";
  return (first + last).toUpperCase();
}

/** Quién es: "Docente · Universidad X" (cargo y organización; si faltan, la relación). */
export function authorLine(r: Recommendation, relationship: string) {
  const parts = [r.authorTitle, r.authorOrg].map((x) => x?.trim()).filter(Boolean) as string[];
  return parts.length ? parts.join(" · ") : relationship;
}
