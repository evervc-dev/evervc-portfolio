<p align="center">
  <img src="docs/design/logo/mark-dark.svg" width="72" alt="evervc.dev — logo Prompt" />
</p>

<h1 align="center">evervc.dev</h1>

<p align="center">
  Portafolio y blog técnico con un asistente IA que responde citando fuentes.<br/>
  <strong>Spring Boot 4 · Java 25 · Spring Modulith · Spring AI + pgvector · Next.js 16</strong>
</p>

<p align="center">
  <a href="https://evervc.dev">evervc.dev</a> ·
  <a href="docs/README.md">Documentación</a> ·
  <a href="docs/architecture/overview.md">Arquitectura</a> ·
  <a href="docs/architecture/adr/README.md">Decisiones</a>
</p>

---

## Qué hay aquí

| | |
|---|---|
| 🧱 **Monolito modular** | 7 módulos con fronteras verificadas en cada build y comunicados por eventos persistidos. Listo para extraer servicios sin reescribir. |
| 🤖 **Asistente RAG** | Responde sobre proyectos y artículos con streaming SSE, citas `[n]`, guardarraíles y topes de coste. |
| ✍️ **Editor con copiloto** | Markdown con vista previa idéntica a la pública, imágenes por drag & drop, SEO, tags, revisión y traducción al inglés que no toca el código. |
| 🔐 **Seguridad seria** | JWT en cookie HttpOnly + TOTP obligatorio, anti-CSRF, rate limiting, Turnstile, secretos cifrados AES-GCM. |
| ⚡ **Rápido y barato** | ISR por tags invalidado por eventos; todo el stack en ≈ 1.9 GB de RAM. |
| ⌘ **Para teclado** | Paleta ⌘K y un modo terminal (`` ` ``) con `ls`, `cat`, `open`, `ask`… |

## Estructura

```
apps/
  api/        Spring Boot · módulos auth, portfolio, blog, ai, media, analytics, revalidation
  web/        Next.js · sitio público (en español; inglés listo pero en pausa) + panel /admin
docs/         especificación viva: requisitos, arquitectura, ADRs, pruebas, operación
infra/        docker compose de desarrollo y de producción
scripts/      utilidades (bump de versión Gitflow)
.github/      CI/CD por app → GHCR → Coolify, reglas de Gitflow
```

## Arrancar en local

Requisitos: Docker, JDK 25+, Node 24+.

```bash
docker compose -f infra/docker-compose.dev.yml up -d     # Postgres 18 + pgvector, MinIO

# API → http://localhost:8080
cd apps/api
APP_JWT_SECRET=local-dev-secret-please-change-0123456789 APP_ENCRYPTION_KEY=local \
APP_COOKIE_SECURE=false APP_MFA_REQUIRED=false APP_ADMIN_EMAIL=admin@evervc.dev APP_ADMIN_PASSWORD=local-admin-password \
GEMINI_API_KEY=<tu-clave> ./mvnw spring-boot:run

# Web → http://localhost:3000   (panel en /admin)
cd apps/web && cp .env.example .env.local && npm ci && npm run dev
```

Todas las variables: [docs/operations/environment.md](docs/operations/environment.md).

## Pruebas

```bash
cd apps/api && ./mvnw verify          # unitarias + Modulith + integración (Testcontainers, IA simulada)
cd apps/web && npm run lint && npm run typecheck && npm test && npm run build
cd apps/web && npm run e2e            # Playwright, con API y web levantadas
```

Estrategia e inventario: [docs/testing/strategy.md](docs/testing/strategy.md).

## Flujo

Gitflow con SemVer independiente por app (`api-vX.Y.Z`, `web-vX.Y.Z`): `develop` despliega a staging y los tags en
`main` a producción. Ver [CONTRIBUTING.md](CONTRIBUTING.md) y [docs/workflow](docs/workflow/gitflow.md).
