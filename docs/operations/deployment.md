# Despliegue

## Topología

```mermaid
flowchart LR
  U([Internet]) --> CF[Cloudflare<br/>DNS · TLS · WAF · Access]
  GH([GitHub Actions]) -->|POST /api/v1/deploy| CF
  CF -->|Tunnel cloudflared| T[Traefik · proxy de Coolify<br/>localhost:80]
  CF -->|Tunnel| CO[Panel Coolify<br/>localhost:8000]
  subgraph S[Stack Docker Compose en Coolify]
    W[web :3000] & A[api :8080] & M[minio :9000]
    A --> P[(postgres · pgvector)]
    A --> M
    W <--> A
  end
  T --> W & A & M
```

| Dominio | Servicio | Notas |
|---|---|---|
| `evervc.dev` | web:3000 | Única URL del sitio (sin `www`; es el único origen de `APP_CORS_ORIGINS`) |
| `api.evervc.dev` | api:8080 | Opcional: regla WAF que bloquee `/actuator/**` salvo `health` |
| `media.evervc.dev` | minio:9000 | Regla WAF: solo `GET`/`HEAD` bajo `/devfolio-media/public/`; caché de Cloudflare 1 año |
| `coolify.evervc.dev` | panel de Coolify (:8000) | Cloudflare Access (código al correo) + aplicación *Bypass* solo para `/api/v1/deploy` |

- **Cloudflare Tunnel** evita abrir puertos en el router. Las rutas de la web, la API y media apuntan a `http://localhost:80`
  (Traefik); Traefik reparte por dominio. El stack no publica puertos en el host: el servidor es compartido y no deben chocar.
- En Coolify los dominios de cada servicio se escriben con `http://` y el puerto del contenedor
  (`http://api.evervc.dev:8080`): el TLS lo pone Cloudflare. Con `https://` Coolify intenta Let's Encrypt y entra en bucle.
- Coolify avisa «DNS is not configured» porque el dominio apunta a Cloudflare y no a la IP del servidor: es esperado
  (se puede desactivar en *Settings → Advanced → DNS Validation*).

## Presupuesto de memoria (servidor de 12 GB compartido)

| Contenedor | Límite | Uso medido en local |
|---|---|---|
| api | 768 MB | ~580 MB RSS tras arranque y prueba E2E |
| web | 384 MB | — |
| postgres | 512 MB | — |
| minio | 256 MB | — |
| **Total** | **≈ 1.9 GB** | |

## Primer despliegue (Coolify 4.7)

1. **GHCR**: marca `devfolio-api` y `devfolio-web` como públicos en GitHub → *Packages*
   (o `docker login ghcr.io` en el servidor con un PAT `read:packages`).
2. **Stack**: en Coolify, recurso *Docker Compose Empty* con el contenido de
   [`infra/docker-compose.prod.yml`](../../infra/docker-compose.prod.yml). Rellena las variables de
   [environment.md](environment.md) (plantilla: `infra/.env.prod.example`) y asigna los dominios de `web`, `api` y `minio`.
   Postgres (con pgvector) y MinIO viven dentro del stack con volúmenes persistentes; la API crea el bucket y su política.
3. **Cloudflare**: rutas del tunnel (`evervc.dev`, `api`, `media` → `localhost:80`; `coolify` → `localhost:8000`),
   Access para el panel, reglas WAF y caché de `media` (tabla de arriba).
4. **Webhook**: activa la API de Coolify (*Settings → Advanced*) y crea un token con permiso **deploy**. En GitHub,
   environment `production`:
   - Secrets: `COOLIFY_URL` (`https://coolify.evervc.dev`), `COOLIFY_TOKEN`
   - Variables: `COOLIFY_API_UUID` y `COOLIFY_WEB_UUID` (ambas = UUID del stack), `NEXT_PUBLIC_API_URL`,
     `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_MEDIA_HOST`, `NEXT_PUBLIC_I18N_ENABLED`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
5. **Primer login**: `/admin/login` con `APP_ADMIN_EMAIL` / `APP_ADMIN_PASSWORD`, escanea el QR. Después borra
   `APP_ADMIN_PASSWORD` del entorno (solo se usa si el admin no existe).
6. **Contenido**: edita el perfil, sube el CV y pulsa *Reindexar IA* en el dashboard.
7. **Turnstile** (opcional): pon `TURNSTILE_SECRET` en Coolify solo cuando la web esté construida con
   `NEXT_PUBLIC_TURNSTILE_SITE_KEY`; si no, el chat exige un token que la web nunca envía.

## Despliegues siguientes

Automáticos ([Gitflow](../workflow/gitflow.md)):
- push a `develop` → imagen `:develop` → environment **staging**.
- tag `api-vX.Y.Z` / `web-vX.Y.Z` en `main` → imágenes `:X.Y.Z`, `:X.Y`, `:latest` → environment **production**
  (configurable con aprobación manual en GitHub).

El job *Deploy en Coolify* llama a `POST /api/v1/deploy?uuid=…` (Coolify 4.7 responde **405** a `GET`). Un deploy por
la API **descarga siempre las imágenes nuevas**; el botón *Redeploy* del panel no: para un despliegue manual con imagen
nueva usa *Pull Latest Images & Restart*. Como las dos variables de UUID apuntan al mismo stack, un tag de la API también
reinicia la web (unos segundos).

Las migraciones Flyway se aplican al arrancar la API. Son **solo hacia delante**: nunca edites una migración aplicada.

Límites de descarga en CI: con los secretos de repositorio `DOCKERHUB_USERNAME` y `DOCKERHUB_TOKEN` (token de solo
lectura) los workflows inician sesión en Docker Hub antes de bajar imágenes (bases, buildkit, Testcontainers) y evitan el
`429` de los runners compartidos. Sin ellos el paso se salta. La distribución de Maven que baja `./mvnw` se guarda en
caché (`~/.m2/wrapper`) para no pedirla a Maven Central en cada ejecución.

## Rollback

En Coolify cambia `API_VERSION` o `WEB_VERSION` a la versión anterior (p. ej. `0.1.4`) y redespliega. Si la versión nueva
incluía una migración, revisa que la anterior sea compatible con el esquema nuevo antes de volver (por eso las
migraciones se escriben *expand → contract*: primero añadir, en otra versión quitar).
