# ADR-0009 · Java 25 + Spring Boot 4 + Next.js 16

**Estado:** Aceptado · 2026-12

## Decisión
- **Java 25 (LTS)** con **hilos virtuales** activados: las llamadas bloqueantes a Gemini/MinIO/Postgres no consumen
  hilos de plataforma.
- **Spring Boot 4.2**, Spring AI 2.1, Spring Modulith 2.2 (líneas compatibles con Boot 4).
- **Next.js 16** (App Router, `proxy.ts`, `revalidateTag`), React 19, Tailwind CSS v4 (configuración CSS-first).

## Consecuencias
- ✅ Soporte largo y lo último del ecosistema (es parte del mensaje del portafolio).
- ⚠️ Algunas librerías aún publican para Boot 3: se fijaron versiones verificadas en el `pom.xml`
  (p. ej. OkHttp 5 necesita el artefacto `okhttp-jvm` explícito para MinIO).
