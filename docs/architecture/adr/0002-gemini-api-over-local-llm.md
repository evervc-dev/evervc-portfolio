# ADR-0002 · Gemini por API en lugar de un LLM local

**Estado:** Aceptado · 2026-12

## Contexto
El plan inicial contemplaba Ollama. Un modelo útil de 7–8 B parámetros cuantizado ocupa 5–6 GB de RAM y en un
i5 de 3.ª gen sin GPU genera ~2–4 tokens/s: inaceptable para un chat en vivo, y dejaría sin memoria al resto de
proyectos del servidor.

## Decisión
- **Chat**: `gemini-3.5-flash-lite` (configurable con `GEMINI_CHAT_MODEL`). *Nota 2026-12: `gemini-2.5-flash` dejó de estar disponible para cuentas nuevas; por eso el modelo nunca va fijo en el código.*
- **Embeddings**: `gemini-embedding-001` con salida truncada a **768 dimensiones** (Matryoshka).
- Integración con **Spring AI** (`spring-ai-starter-model-google-genai`): cambiar de proveedor es cambiar un starter
  y propiedades, no código (`ChatClient`, `EmbeddingModel`, `VectorStore` son abstracciones).
- Topes de coste en el código: por visitante/minuto, por visitante/día y **global/día** (`ChatGuard`).

## Consecuencias
- ✅ ~0 MB de RAM extra, respuestas en streaming en < 1 s.
- ✅ El nivel gratuito / de bajo coste cubre de sobra el tráfico de un portafolio.
- ⚠️ Dependencia de un tercero: si Gemini falla, el chat responde con un error amable y la ingesta queda pendiente
  (eventos persistidos); el resto del sitio no se ve afectado.
- ⚠️ El contenido publicado se envía a Google para generar embeddings: es contenido público, no datos personales.
  Las preguntas del chat se envían sin identificadores del visitante.
