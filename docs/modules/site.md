# Módulo `site`

Ajustes del sitio editables desde el panel (**Ajustes**): orden y visibilidad de las secciones de la portada, textos
de la insignia de disponibilidad y de los títulos de sección, SEO por defecto, pie de página y tono del asistente IA.
Lo que se deja vacío usa el texto por defecto de la web (`messages/*.json`).

**Paquete:** `com.evervc.devfolio.site` · **Eventos:** `SiteSettingsChanged` · **API pública del módulo:** `AssistantSettings`

## Requisitos funcionales

| ID | Requisito | Verificado por |
|---|---|---|
| SITE-FR-01 | El dueño edita los ajustes en un formulario por secciones; los textos son bilingües `{es, en}` | `app/admin/site` · manual |
| SITE-FR-02 | Las secciones de la portada se pintan en el orden guardado y las ocultas no aparecen; Contacto va siempre al final | `ApiFlowIT#siteSettingsAreEditableAndPublicFallsBackToNull` · `lib/site.test.ts` |
| SITE-FR-03 | La vista pública devuelve `null` en lo no personalizado (la web usa su texto por defecto) y nunca expone las indicaciones del asistente | `ApiFlowIT` |
| SITE-FR-04 | El tono y las indicaciones extra se añaden al prompt del asistente, siempre por debajo de sus reglas | `RagChatService#promptParams` |
| SITE-FR-05 | Guardar revalida todas las páginas de la web (etiqueta `site`) | `SiteSettingsChanged` → `revalidation` |
| SITE-FR-06 | Efecto de temporada: ninguno, automático por fecha o uno fijo. La API valida solo el formato; el catálogo está en la web ([guía](../design/seasonal-effects.md)) | `ApiFlowIT` · `features/seasonal/resolve.test.ts` |

## Diseño
- Fila única (`site_settings.id = 1`, V13) con un documento `jsonb`: añadir un ajuste no necesita migración; en los
  documentos antiguos el campo nuevo llega como `null`.
- `SiteSettingsData` normaliza las secciones: siempre las 6 conocidas, sin repetidas ni claves inventadas.
- Las indicaciones del dueño se insertan en el prompt sin llaves (`{` → `(`) para que no se interpreten como variables.

## API

| Método | Ruta | Notas |
|---|---|---|
| GET | `/api/v1/public/site?locale=` | Ajustes ya localizados (cae al español) |
| GET / PUT | `/api/v1/admin/site` | Documento completo; validación de longitudes y URL (422 por campo) |
