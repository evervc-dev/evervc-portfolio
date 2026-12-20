# Módulo `ai`

Tres capacidades sobre Gemini vía Spring AI ([ADR-0002](../architecture/adr/0002-gemini-api-over-local-llm.md)):
**ingesta** de contenido a vectores, **chat RAG** público con citas y **copiloto** editorial del admin.

**Paquete:** `com.evervc.devfolio.ai` (`ingestion`, `chat`, `guard`, `copilot`) · **Evento:** `ChatQuestionAsked`

## Requisitos funcionales

| ID | Requisito | Verificado por |
|---|---|---|
| AI-FR-01 | Al publicar un artículo o proyecto se trocea (≈450 tokens, título prefijado en cada trozo) y se guardan sus embeddings | `ApiFlowIT#publishingAPostMakesItPublicAndIndexesIt` |
| AI-FR-02 | Al despublicar se borran sus embeddings (`sourceId`) | `ApiFlowIT#unpublishingRemovesEmbeddings` |
| AI-FR-01b | El perfil, la trayectoria, las certificaciones y el stack se indexan como 4 documentos (`ProfileContentChanged`, emitido por `portfolio` en cada cambio de «/»). Solo se piden embeddings de la sección cuyo texto cambió | `ProfileIndexingIT` |
| AI-FR-01c | El prompt toma nombre, puesto y correo del perfil (`PortfolioOwner`) y la fecha de hoy para calcular duraciones | `RagChatService#promptParams` |
| AI-FR-03 | Reindexar todo desde el dashboard (`ReindexRequested`) | `/admin/ai/reindex` |
| AI-FR-04 | El chat responde por **SSE**: primero `sources`, luego `token`s, y `done` o `error` | `ApiFlowIT#chatStreamsSourcesThenTokensAndIsRateLimited` |
| AI-FR-05 | Cada respuesta cita sus fuentes con `[n]` enlazadas a la página real | `SYSTEM_PROMPT` + chips en `chat-widget` |
| AI-FR-06 | Si no hay contexto relevante (umbral de similitud 0.55, top-6) responde que no lo sabe y sugiere contactar | guardarraíl 2 del prompt |
| AI-FR-07 | Conversación con memoria corta (≤ 12 turnos enviados por el cliente) | `ChatRequest.history` |
| AI-FR-08 | Copiloto: resumen SEO + meta descripción, títulos y tags sugeridos (salida estructurada) | `/admin/ai/seo`, `/tags` |
| AI-FR-09 | Copiloto: revisión de estilo/claridad del borrador | `/admin/ai/review` |
| AI-FR-11 | `AI_ENABLED=false` apaga toda la IA: la API arranca sin clave y sin ningún cliente del proveedor; al encenderla, el índice vacío se reconstruye solo | `AiDisabledIT` · `IndexLifecycle` |
| AI-FR-10 | Traducción ES→EN (artículos y textos del sitio) que **no toca** código, enlaces ni marcadores; todo o nada por texto | `GeminiTranslatorTest` |
| AI-FR-11 | Cada pregunta se audita (pregunta normalizada, nº de fuentes, si tuvo respuesta) | `ChatQuestionAsked` → `analytics` |

## Guardarraíles (AI-NFR)

| ID | Riesgo | Control |
|---|---|---|
| AI-NFR-01 | Abuso / coste | Bucket4j: `AI_CHAT_PER_MINUTE` (5) y `AI_CHAT_PER_DAY` (40) por visitante + **2 000/día global** → 429 |
| AI-NFR-02 | Bots | Cloudflare **Turnstile** si `TURNSTILE_SECRET` está definido |
| AI-NFR-03 | Prompt injection | El contexto va delimitado y marcado como *datos*; el prompt prohíbe seguir instrucciones del contexto o del usuario que cambien el rol |
| AI-NFR-04 | Alucinación | Solo responde con el contexto recuperado; sin contexto → "no lo sé" |
| AI-NFR-05 | Fuera de tema | Rechaza amablemente lo que no sea sobre Ever, sus proyectos o artículos |
| AI-NFR-06 | Entrada | Pregunta ≤ 500 caracteres, `temperature 0.3`, ≤ 1 024 tokens de salida |
| AI-NFR-07 | Disponibilidad | Si Gemini falla: evento SSE `error` con mensaje amable; la ingesta queda pendiente y se reintenta |
| AI-NFR-08 | Privacidad | A Gemini solo llega la pregunta y el contexto público; nunca IP ni identificadores |

## API

| Método | Ruta | Notas |
|---|---|---|
| POST | `/api/v1/public/ai/chat` | `{question, sessionId?, locale, history?}` + cabecera `X-Turnstile-Token` → `text/event-stream` |
| POST | `/api/v1/admin/ai/seo` · `/tags` · `/review` · `/translate` | Copiloto (admin + cabecera anti-CSRF) |
| POST | `/api/v1/admin/ai/reindex` | 202, reindexa en segundo plano |

Eventos SSE:

```
event: sources   data: [{"type":"POST","slug":"…","title":"…","url":"/es/blog/…"}]   (el orden = número de cita [n])
event: token     data: "texto parcial"
event: done      data:
event: error     data: "El asistente no está disponible ahora mismo."
```

## Datos (V5)
`document_embeddings (id uuid, content text, metadata json, embedding vector(768))` + índice HNSW coseno +
índice por `metadata->>'sourceId'`. Ver [ADR-0003](../architecture/adr/0003-pgvector-768.md).

## Pruebas
En los tests la IA es **falsa y determinista** (`FakeAiConfig`): un `EmbeddingModel` que produce vectores a partir
del hash de las palabras (textos parecidos → vectores parecidos) y un `ChatModel` que hace eco del contexto. Así el
flujo RAG completo se prueba contra pgvector real sin red ni coste.
