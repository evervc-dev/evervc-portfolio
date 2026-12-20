# ADR-0012 · Inglés generado con IA: memoria de traducción por huella del texto

**Estado:** Aceptado · 2026-12 · Sustituye la edición en dos idiomas de [ADR-0008](0008-bilingual-content.md) para el
portafolio y da salida a la pausa de [ADR-0011](0011-pause-translation.md)

## Contexto
El dueño escribe solo en español. Guardar `{"es", "en"}` en cada campo obliga a mantener ambos: al editar el español, el
inglés queda desfasado sin que nadie lo note.

## Decisión
- Tabla `translations`: clave = SHA-256 del texto en español, valor = su traducción. Si el texto cambia, cambia la clave:
  **nunca se sirve una traducción de otra versión**. Mientras falta, se muestra el español.
- Módulo `translation`, que no conoce a los demás: `portfolio` y `site` aportan sus textos (`TranslationSource`) y `ai` el
  motor (`TextTranslator`).
- Se traduce solo lo publicado, en segundo plano, al guardar. En *Panel › Inglés* se revisa, corrige o vuelve a traducir.
- Código, destinos de enlaces y `{name}`/`{email}` se cambian por fichas antes de enviarlos. Si la respuesta pierde o repite
  una ficha, o llega cortada, se descarta.
- Las palabras de otra persona (recomendaciones) se pueden volver a traducir, pero no reescribir, y la web indica que
  están traducidas.
- Los artículos siguen siendo una fila por idioma (ADR-0008): la IA prepara un borrador en inglés que se revisa y publica.
- El valor `en` de los campos JSON deja de leerse, salvo en el CV (un archivo por idioma).

## Consecuencias
- ✅ Un solo idioma que escribir; un texto repetido se traduce una vez.
- ✅ Sin IA disponible, el sitio en inglés sigue funcionando con textos en español.
- ⚠️ Cambiar una coma en español descarta la corrección manual de ese texto.
- ⚠️ Los textos publicados se envían a Gemini (lo dice el aviso de privacidad).
- `NEXT_PUBLIC_I18N_ENABLED` sigue decidiendo si `/en` se publica: se puede revisar el inglés antes de activarlo.
