# Changelog

Formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) · versiones [SemVer](docs/workflow/versioning.md) por app.

## [Sin publicar]

## [0.1.0] · 2026-12-10

### API
- Monolito modular (Spring Modulith 2.2) sobre Spring Boot 4.2 / Java 25 con hilos virtuales.
- `auth`: login con contraseña + TOTP obligatorio, JWT en cookie HttpOnly/Secure/Strict, anti-CSRF, bloqueo por intentos, rate limit de login.
- `portfolio`: perfil, proyectos (con monitor de salud), skills, experiencia y certificaciones bilingües.
- `blog`: artículos ES/EN con ciclo DRAFT/PUBLISHED/ARCHIVED, tags, vistas únicas anónimas y reacciones.
- `ai`: ingesta a pgvector (768 dims), chat RAG por SSE con citas y guardarraíles, copiloto (SEO, tags, revisión, traducción).
- `media`: subida validada por firma real a MinIO.
- `analytics`: dashboard, auditoría de logins y preguntas, retención de 180 días.
- `revalidation`: ISR bajo demanda de la web por tags.

### Web
- Sitio bilingüe con Next.js 16: landing, proyectos, blog (Shiki, Mermaid, TOC, RSS, OG, JSON-LD), sitemap y robots.
- Asistente IA flotante, paleta ⌘K, modo terminal, menú bento, tema claro/oscuro.
- Panel `/admin`: login 2FA con enrolamiento por QR, dashboard, editor dividido con copiloto y drag & drop, gestión del portafolio.

### Infra
- Imágenes Docker multi-stage sin root; compose de desarrollo y producción con límites de memoria.
- CI/CD por app hacia GHCR y Coolify; reglas de Gitflow; Dependabot.
