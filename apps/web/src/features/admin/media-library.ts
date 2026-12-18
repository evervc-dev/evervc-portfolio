/** Tipos y utilidades de la biblioteca de archivos (MinIO) del panel. */
export interface MediaFile {
  key: string; url: string; folder: string; name: string; size: number; lastModified: string;
  usedBy: string[]; used: boolean; recent: boolean;
}
export interface DeleteResult { deleted: string[]; skipped: { key: string; reason: string }[]; freedBytes: number }
export type MediaFilter = "ALL" | "UNUSED" | "USED";

/** Se puede borrar si nada lo usa y tiene más de 24 h (la API lo vuelve a comprobar). */
export const deletable = (f: MediaFile) => !f.used && !f.recent;

export const isImage = (name: string) => /\.(png|jpe?g|webp|gif|avif)$/i.test(name);

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  const units = ["KB", "MB", "GB"];
  let v = n / 1024, i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toLocaleString("es", { maximumFractionDigits: v < 10 ? 1 : 0 })} ${units[i]}`;
}

export function summarize(files: MediaFile[]) {
  const sum = (xs: MediaFile[]) => xs.reduce((a, f) => a + f.size, 0);
  const removable = files.filter(deletable);
  return { count: files.length, bytes: sum(files), removable, removableBytes: sum(removable),
           unused: files.filter((f) => !f.used).length };
}

export function applyFilter(files: MediaFile[], filter: MediaFilter) {
  return filter === "ALL" ? files : files.filter((f) => (filter === "USED" ? f.used : !f.used));
}

/** Texto del aviso tras borrar; los omitidos llevan su motivo. */
export function resultMessage(r: DeleteResult): { ok: string | null; warn: string | null } {
  const ok = r.deleted.length ? `${r.deleted.length === 1 ? "Se borró 1 archivo" : `Se borraron ${r.deleted.length} archivos`} (${formatBytes(r.freedBytes)} liberados)` : null;
  const warn = r.skipped.length
    ? `No se borr${r.skipped.length === 1 ? "ó 1 archivo" : `aron ${r.skipped.length} archivos`}: ${r.skipped.map((s) => `${s.key.split("/").pop()} (${s.reason})`).join("; ")}`
    : null;
  return { ok, warn };
}
