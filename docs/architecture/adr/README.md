# Architecture Decision Records

Formato [MADR](https://adr.github.io/madr/) reducido: contexto → decisión → consecuencias. Un ADR aceptado no se edita:
se reemplaza con uno nuevo que lo marque como *Superseded*.

| # | Decisión | Estado |
|---|---|---|
| [0001](0001-modular-monolith.md) | Monolito modular con Spring Modulith | Aceptado |
| [0002](0002-gemini-api-over-local-llm.md) | Gemini por API en lugar de un LLM local (Ollama) | Aceptado |
| [0003](0003-pgvector-768.md) | pgvector en el mismo Postgres, embeddings de 768 dimensiones | Aceptado |
| [0004](0004-records-no-lombok.md) | Records de Java en lugar de Lombok/MapStruct | Aceptado |
| [0005](0005-cookie-jwt-totp.md) | JWT en cookie HttpOnly + TOTP obligatorio + cabecera anti-CSRF | Aceptado |
| [0006](0006-on-demand-isr.md) | ISR bajo demanda por tags, disparado por eventos | Aceptado |
| [0007](0007-in-memory-rate-limiting.md) | Rate limiting en memoria con Bucket4j | Aceptado |
| [0008](0008-bilingual-content.md) | Contenido bilingüe: un artículo por idioma unido por `translationKey` | Aceptado |
| [0009](0009-java25-boot4-next16.md) | Java 25 + Spring Boot 4 + Next.js 16 | Aceptado |
| [0010](0010-monorepo.md) | Monorepo con dos apps y pipelines independientes | Aceptado |
| [0011](0011-pause-translation.md) | Traducción en pausa: solo español, reactivable con `NEXT_PUBLIC_I18N_ENABLED` | Aceptado |
| [0012](0012-ai-english-translation-memory.md) | Inglés generado con IA: memoria de traducción por huella del texto | Aceptado |
