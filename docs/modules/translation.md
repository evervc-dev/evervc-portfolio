# Módulo `translation`

Inglés generado con IA a partir del contenido en español. Decisión: [ADR-0012](../architecture/adr/0012-ai-english-translation-memory.md).

**Paquete:** `com.evervc.devfolio.translation`

## Requisitos funcionales

| ID | Requisito | Verificado por |
|---|---|---|
| TRAD-FR-01 | Al guardar contenido publicado se traduce solo lo que falta, en segundo plano | `ApiFlowIT#spanishContentIsTranslatedToEnglish` |
| TRAD-FR-02 | Si el español cambia no se sirve la traducción anterior; sin traducción se muestra el español | `ApiFlowIT` |
| TRAD-FR-03 | El dueño corrige una traducción o pide otra; lo generado nunca pisa una corrección | `ApiFlowIT` |
| TRAD-FR-04 | La cita de una recomendación no se reescribe (422) y la web indica que está traducida | `ApiFlowIT` |
| TRAD-FR-07 | Sin IA (`AI_ENABLED=false`) lo pendiente se escribe a mano, también las recomendaciones; pedir una traducción da 409 | `AiDisabledIT` |
| TRAD-FR-05 | Al borrar un texto se borra su traducción | `ApiFlowIT` |
| TRAD-FR-06 | Código, enlaces y `{name}`/`{email}` vuelven intactos o la traducción se descarta | `GeminiTranslatorTest` |

## API (admin)

| Método | Ruta | Notas |
|---|---|---|
| GET | `/api/v1/admin/translations` | `{auto, running, error, items:[{id, group, label, source, text, edited, authored}]}`; `text` null = pendiente; `auto` false = sin IA; `authored` = palabras de otra persona |
| POST | `/api/v1/admin/translations/run` | 202: traduce lo pendiente |
| PUT | `/api/v1/admin/translations/{id}` | `{text}` corrige a mano |
| POST | `/api/v1/admin/translations/{id}/redo` | 202: descarta y vuelve a traducir |

## Eventos
- Escucha `SourceTextChanged` (lo publican `portfolio` y `site` al guardar).
- Publica `TranslationsChanged` → `revalidation` invalida `portfolio` y `site`.

## Añadir un texto traducible
Pásalo por `Translations.Reader` en la vista pública **y** devuélvelo en el `TranslationSource` de su módulo
(`PortfolioTexts`, `SiteTexts`). Si solo haces lo primero, se quedará siempre en español.
