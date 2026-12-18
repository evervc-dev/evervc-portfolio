import { SOCIAL_NETWORKS } from "@/components/brand/social-links";
import { isEmail, isHttpUrl, type FieldErrors } from "./form-field";
import type { Field, Link, Pair, Picture, Row } from "./fields";

const REQUIRED = "Este campo es obligatorio";
const URL_MSG = "Debe ser una URL completa que empiece por https://";

/**
 * Validación en el navegador con las mismas reglas que la API (la API vuelve a validar: esto solo evita el viaje y
 * marca los campos antes de enviar). Devuelve un mensaje por campo.
 */
export function validate(fields: Field[], row: Row): FieldErrors {
  const errors: FieldErrors = {};
  const str = (x: unknown) => (typeof x === "string" ? x.trim() : "");
  for (const f of fields) {
    const v = row[f.key];
    let msg: string | undefined;
    switch (f.type) {
      case "text": case "url": case "textarea": case "date": {
        const s = str(v);
        if (!s) { if (f.required) msg = REQUIRED; break; }
        if ((f.type === "text" || f.type === "url" || f.type === "textarea") && f.maxLength && s.length > f.maxLength) msg = `Máximo ${f.maxLength} caracteres (llevas ${s.length})`;
        else if (f.type === "url" && !isHttpUrl(s)) msg = URL_MSG;
        else if (f.type === "text" && f.format === "email" && !isEmail(s)) msg = "Escribe un correo válido, p. ej. nombre@dominio.com";
        else if (f.type === "date" && f.after && str(row[f.after]) && s < str(row[f.after])) {
          const other = fields.find((x) => x.key === f.after)?.label ?? f.after;
          msg = `No puede ser anterior a «${other}»`;
        }
        break;
      }
      case "number": {
        const min = f.min ?? 0;
        if (typeof v === "number" && (v < min || (f.max !== undefined && v > f.max))) msg = f.max !== undefined ? `Debe estar entre ${min} y ${f.max}` : `Debe ser ${min} o más`;
        break;
      }
      case "localized": {
        const map = (v as Record<string, string> | null) ?? {};
        if (f.required && !str(map.es)) msg = "Escribe el texto en español";
        else if (f.maxLength) {
          const long = Object.values(map).find((x) => str(x).length > f.maxLength!);
          if (long) msg = `Máximo ${f.maxLength} caracteres (llevas ${str(long).length})`;
        }
        break;
      }
      case "select":
        if (f.required && !str(v)) msg = "Elige una opción";
        break;
      case "upload": {
        const urls = f.localized ? Object.values((v as Record<string, string> | null) ?? {}) : [v];
        if (f.required && !urls.some((u) => str(u))) msg = REQUIRED;
        else if (urls.some((u) => str(u) && !isHttpUrl(str(u)))) msg = "Sube un archivo o pega una URL que empiece por https://";
        break;
      }
      case "links": {
        const list = (v as Link[] | null) ?? [];
        const i = list.findIndex((l) => !str(l.url) || !isHttpUrl(str(l.url)) || str(l.label).length > 40);
        if (list.length > f.max) msg = `Máximo ${f.max}`;
        else if (i >= 0) {
          const l = list[i]!;
          msg = !str(l.url) ? `Falta la URL del n.º ${i + 1}` : !isHttpUrl(str(l.url)) ? `N.º ${i + 1}: ${URL_MSG}` : `N.º ${i + 1}: el nombre admite máximo 40 caracteres`;
        }
        break;
      }
      case "gallery": {
        const list = (v as Picture[] | null) ?? [];
        const i = list.findIndex((p) => !str(p.url) || !isHttpUrl(str(p.url)) || str(p.caption).length > 120);
        if (list.length > f.max) msg = `Máximo ${f.max} imágenes`;
        else if (i >= 0) {
          const p = list[i]!;
          msg = !str(p.url) ? `Falta subir la imagen ${i + 1}` : !isHttpUrl(str(p.url)) ? `Imagen ${i + 1}: sube un archivo o pega una URL que empiece por https://` : `Imagen ${i + 1}: el pie admite máximo 120 caracteres`;
        }
        break;
      }
      case "pairs": {
        const list = (v as Pair[] | null) ?? [];
        const i = list.findIndex((p) => !str(p.name) || str(p.name).length > f.nameMax || str(p.level).length > f.levelMax);
        if (list.length > f.max) msg = `Máximo ${f.max}`;
        else if (i >= 0) {
          const p = list[i]!;
          msg = !str(p.name) ? `Falta el nombre del n.º ${i + 1}` : str(p.name).length > f.nameMax ? `N.º ${i + 1}: máximo ${f.nameMax} caracteres` : `N.º ${i + 1}: el nivel admite máximo ${f.levelMax} caracteres`;
        }
        break;
      }
      case "socials": {
        const bad = SOCIAL_NETWORKS.find((n) => { const u = str(((v as Record<string, string> | null) ?? {})[n.key]); return u && !isHttpUrl(u); });
        if (bad) msg = `La URL de ${bad.label} debe ser completa (https://…)`;
        break;
      }
    }
    if (msg) errors[f.key] = msg;
  }
  return errors;
}
