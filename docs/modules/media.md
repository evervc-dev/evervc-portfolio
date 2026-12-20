# Módulo `media`

Subida de imágenes (y del CV en PDF) desde el editor con drag & drop, almacenadas en MinIO
(`cgr.dev/chainguard/minio`) y servidas públicamente desde `media.evervc.dev`.

**Paquete:** `com.evervc.devfolio.media` · **Puerto:** `MediaStorage` · **Adaptador:** `infrastructure/MinioMediaStorage`

## Requisitos

| ID | Requisito | Verificado por |
|---|---|---|
| MEDIA-FR-01 | El admin sube un archivo y recibe su URL pública | `POST /admin/media` |
| MEDIA-FR-02 | Con la primera operación se crea el bucket con política de lectura pública **solo** para el prefijo `public/*` | `MinioMediaStorage` |
| MEDIA-FR-03 | El admin ve todos los archivos, dónde se usa cada uno, y borra solo los que no se usan y tienen más de 24 h | `MediaLibraryTest` · `MediaUsageIT` |
| MEDIA-FR-04 | Varias primeras subidas a la vez crean el bucket una sola vez | `MinioMediaStorageTest` |
| MEDIA-NFR-01 | Máx. 8 MB; tipos permitidos PNG, JPEG, WebP, GIF, AVIF y PDF | 400 |
| MEDIA-NFR-02 | El tipo se decide por la **firma real** del archivo (*magic bytes*), no por el `Content-Type` declarado ni la extensión | `FileSniffingTest#detectsRealTypeIgnoringClaimedContentType` |
| MEDIA-NFR-03 | Nombre de objeto generado (`public/{carpeta}/{fecha}/{uuid8}-{nombre-saneado}.ext`): sin path traversal ni colisiones | `MediaAdminController` |

## API
| Método | Ruta | Notas |
|---|---|---|
| POST | `/api/v1/admin/media` | `multipart/form-data` campos `file` y `folder` (por defecto `posts`) → `{key, url, contentType, size}` |
| GET | `/api/v1/admin/media` | Lista con `usedBy`, `used` y `recent` |
| POST | `/api/v1/admin/media/delete` | `{keys}` → `{deleted, skipped, freedBytes}`; vuelve a comprobar el uso |

## Configuración
`MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, `MINIO_BUCKET`, `MINIO_PUBLIC_URL`.
