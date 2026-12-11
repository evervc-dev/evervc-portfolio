# ADR-0003 · pgvector en el mismo Postgres, 768 dimensiones

**Estado:** Aceptado · 2026-12

## Contexto
El RAG necesita un almacén vectorial. Opciones: Qdrant/Weaviate (otro contenedor, más RAM) o pgvector.

## Decisión
- Extensión **pgvector** en el Postgres 18 existente; tabla `document_embeddings` (V5) con índice **HNSW, distancia
  coseno**.
- **768 dimensiones**: `gemini-embedding-001` admite reducción Matryoshka con pérdida mínima de calidad; 768 × 4 B =
  3 KB por chunk frente a 12 KB a 3072 dims, e índice HNSW 4× más pequeño.
- Metadatos (`sourceType`, `sourceId`, `locale`, `slug`, `title`) en JSON para filtrar y citar.
- Esquema gestionado por **Flyway** (`initialize-schema: false` en Spring AI) para que la BD tenga un único dueño.

## Consecuencias
- ✅ Cero servicios nuevos; backups y transacciones compartidas con el resto de datos.
- ✅ Reindexar es borrar por `sourceId` e insertar: idempotente.
- ⚠️ Cambiar de modelo o de dimensión exige reindexar todo (botón *Reindexar* del dashboard + migración del tipo de
  columna).
