# Variables de entorno

Los secretos **nunca** van al repositorio: en producción viven en Coolify (o en `infra/.env.prod`, ignorado por git).
Genera cada secreto con `openssl rand -base64 48`.

## API (`devfolio-api`)

| Variable | Obligatoria | Por defecto | Descripción |
|---|---|---|---|
| `DB_URL` | prod | `jdbc:postgresql://localhost:5432/devfolio` | JDBC de Postgres 18 con pgvector |
| `DB_USER` / `DB_PASSWORD` | prod | `devfolio` | Credenciales |
| `DB_POOL_SIZE` | | `8` | Conexiones Hikari (con hilos virtuales, pocas bastan) |
| `APP_JWT_SECRET` | **sí** | — | Firma HS256 de sesión y challenge (≥ 32 bytes) |
| `APP_ENCRYPTION_KEY` | **sí** | — | Clave AES-256-GCM del secreto TOTP. **Si cambia, hay que re-enrolar el TOTP** |
| `APP_HASH_SALT` | prod | `change-me` | Sal del hash anónimo de visitantes |
| `APP_ADMIN_EMAIL` / `APP_ADMIN_PASSWORD` | 1.er arranque | — | Crea el admin si no existe (contraseña ≥ 12) |
| `APP_SESSION_MINUTES` | | `480` | Duración de la sesión |
| `APP_COOKIE_SECURE` | | `true` | Solo `false` en local por HTTP |
| `APP_MFA_REQUIRED` | | `true` | `false` salta el código 2FA **solo en local**: la API se niega a arrancar si además `APP_COOKIE_SECURE=true`. Nunca lo definas en producción |
| `APP_CORS_ORIGINS` | prod | `http://localhost:3000` | Orígenes permitidos, separados por coma |
| `AI_ENABLED` | | `true` | `false` apaga toda la IA: chat, traducción automática y copiloto ([qué cambia](runbook.md#apagar-o-encender-la-ia)). Solo admite `true` o `false` |
| `GEMINI_API_KEY` | si `AI_ENABLED=true` | — | Clave de Google AI Studio |
| `GEMINI_CHAT_MODEL` | | `gemini-3.5-flash-lite` | Modelo de chat |
| `GEMINI_EMBEDDING_MODEL` | | `gemini-embedding-001` | Modelo de embeddings (768 dims) |
| `AI_CHAT_PROVIDER` / `AI_EMBEDDING_PROVIDER` | | `google-genai` | Para cambiar de proveedor. Para apagar la IA usa `AI_ENABLED` |
| `AI_CHAT_PER_MINUTE` / `AI_CHAT_PER_DAY` | | `5` / `40` | Límites por visitante |
| `TURNSTILE_SECRET` | | vacío | Si se define, el chat exige token Turnstile |
| `MINIO_ENDPOINT` | prod | `http://localhost:9000` | Endpoint S3 interno |
| `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` | prod | `minioadmin` | Credenciales |
| `MINIO_BUCKET` | | `devfolio-media` | Bucket (se crea solo) |
| `MINIO_PUBLIC_URL` | prod | `http://localhost:9000` | Base pública: `https://media.evervc.dev` |
| `WEB_REVALIDATE_URL` | prod | vacío | `http://web:3000/api/revalidate` (vacío = sin ISR bajo demanda) |
| `WEB_REVALIDATE_SECRET` | prod | vacío | Igual a `REVALIDATE_SECRET` de la web |
| `OPENAPI_ENABLED` | | `false` | Expone `/swagger-ui.html` y `/v3/api-docs` |

## Web (`devfolio-web`)

| Variable | Momento | Descripción |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | **build** | API vista desde el navegador: `https://api.evervc.dev` |
| `NEXT_PUBLIC_SITE_URL` | **build** | `https://evervc.dev` (canonical, sitemap, OG) |
| `NEXT_PUBLIC_MEDIA_HOST` | **build** | `media.evervc.dev` (dominio permitido para `next/image`) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | **build** | Clave pública de Turnstile (vacía = sin widget) |
| `NEXT_PUBLIC_I18N_ENABLED` | **build** | `true` publica el inglés (selector, `/en`, `hreflang`, versión en inglés de los artículos). Revísalo antes en *Panel › Inglés*. Por defecto, **en pausa**: solo español y `/en/*` redirige (307) a `/es` |
| `API_INTERNAL_URL` | runtime | API desde el servidor Next: `http://api:8080` |
| `REVALIDATE_SECRET` | runtime | Secreto del webhook `/api/revalidate` |

Las `NEXT_PUBLIC_*` se incrustan en el bundle: se definen como **variables del environment de GitHub**
(`staging` / `production`) y el pipeline las pasa como *build args*.

## Local

```bash
docker compose -f infra/docker-compose.dev.yml up -d

# API
cd apps/api
APP_JWT_SECRET=local-dev-secret-please-change-0123456789 APP_ENCRYPTION_KEY=local-enc-key \
APP_COOKIE_SECURE=false APP_MFA_REQUIRED=false APP_ADMIN_EMAIL=admin@evervc.dev APP_ADMIN_PASSWORD=local-admin-password \
GEMINI_API_KEY=<tu-clave> WEB_REVALIDATE_URL=http://localhost:3000/api/revalidate WEB_REVALIDATE_SECRET=local-revalidate \
./mvnw spring-boot:run

# Web
cd apps/web && cp .env.example .env.local   # REVALIDATE_SECRET=local-revalidate
npm ci && npm run dev
```
