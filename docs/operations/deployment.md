# Despliegue

## Topología

```mermaid
flowchart LR
  U([Internet]) --> CF[Cloudflare<br/>DNS · TLS · WAF]
  CF -->|Tunnel cloudflared| C[Servidor · Coolify]
  subgraph C
    W[web :3000] & A[api :8080] & M[minio :9000]
    A --> P[(postgres)]
    A --> M
    W <--> A
  end
```

| Dominio | Servicio | Notas |
|---|---|---|
| `evervc.dev` | web:3000 | |
| `api.evervc.dev` | api:8080 | Bloquear `/actuator/**` salvo `health` en Cloudflare (regla WAF) |
| `media.evervc.dev` | minio:9000 | Solo `GET` al prefijo `public/`; caché de Cloudflare 1 año |

**Cloudflare Tunnel** evita abrir puertos en el router: todos los servicios escuchan en `127.0.0.1`.

## Presupuesto de memoria (servidor de 12 GB compartido)

| Contenedor | Límite | Uso medido en local |
|---|---|---|
| api | 768 MB | ~580 MB RSS tras arranque y prueba E2E |
| web | 384 MB | — |
| postgres | 512 MB | — |
| minio | 256 MB | — |
| **Total** | **≈ 1.9 GB** | |

## Primer despliegue (Coolify)

1. **GHCR**: tras el primer pipeline, en GitHub → *Packages* marca `devfolio-api` y `devfolio-web` como públicos,
   o añade en Coolify un registro con un PAT `read:packages`.
2. **Base de datos y MinIO**: en Coolify, recursos *PostgreSQL* (imagen `pgvector/pgvector:pg18`) y *MinIO*
   (imagen `cgr.dev/chainguard/minio:latest`) con volúmenes persistentes; o usa `infra/docker-compose.prod.yml` como
   recurso *Docker Compose* (incluye los cuatro servicios y los límites).
3. **Aplicaciones**: dos recursos *Docker Image* (`ghcr.io/evervc-dev/devfolio-api:latest`, `…/devfolio-web:latest`)
   en la misma red, con las variables de [environment.md](environment.md). Healthcheck: el de la imagen.
4. **Webhook**: copia el UUID de cada recurso y un token de API de Coolify a GitHub:
   - Secrets (por environment): `COOLIFY_URL`, `COOLIFY_TOKEN`
   - Variables: `COOLIFY_API_UUID`, `COOLIFY_WEB_UUID`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`,
     `NEXT_PUBLIC_MEDIA_HOST`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
5. **Tunnel**: `cloudflared` con tres *public hostnames* hacia `localhost:3000`, `:8080`, `:9000`.
6. **Primer login**: `/admin/login` con `APP_ADMIN_EMAIL` / `APP_ADMIN_PASSWORD`, escanea el QR. Después puedes
   quitar `APP_ADMIN_PASSWORD` del entorno (solo se usa si el admin no existe).
7. **Contenido**: edita el perfil (busca `[EDITAR]`), sube el CV y pulsa *Reindexar IA* en el dashboard.

## Despliegues siguientes

Automáticos ([Gitflow](../workflow/gitflow.md)):
- push a `develop` → imagen `:develop` → environment **staging**.
- tag `api-vX.Y.Z` / `web-vX.Y.Z` en `main` → imágenes `:X.Y.Z`, `:X.Y`, `:latest` → environment **production**
  (configurable con aprobación manual en GitHub).

Las migraciones Flyway se aplican al arrancar la API. Son **solo hacia delante**: nunca edites una migración aplicada.

## Rollback

En Coolify cambia la etiqueta de la imagen a la versión anterior (`:0.1.0`) y redespliega. Si la versión nueva
incluía una migración, revisa que la anterior sea compatible con el esquema nuevo antes de volver (por eso las
migraciones se escriben *expand → contract*: primero añadir, en otra versión quitar).
