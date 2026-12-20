# Runbook

## Salud

| Comprobación | Comando | Esperado |
|---|---|---|
| API viva | `curl -s https://api.evervc.dev/actuator/health` | `{"status":"UP"}` |
| Web | `curl -sI https://evervc.dev/es` | `200` |
| Estado de proyectos | `curl -s https://api.evervc.dev/api/v1/public/projects/status` | `UP` |
| Eventos pendientes | `SELECT listener_id, count(*) FROM event_publication WHERE completion_date IS NULL GROUP BY 1;` | 0 filas |

## Incidencias

### El chat responde "El asistente no está disponible"
1. Logs de la API: `401/403 API_KEY_INVALID` → renueva `GEMINI_API_KEY`; `429 RESOURCE_EXHAUSTED` → cuota de
   Gemini agotada (baja `AI_CHAT_PER_DAY` o sube de plan).
2. Si muchos visitantes reciben 429 propio, se alcanzó el tope global diario (2 000): se reinicia a las 00:05 UTC.

### Un artículo publicado no aparece en el chat
Su ingesta falló (p. ej. Gemini caído). Consulta eventos pendientes (arriba) y pulsa **Reindexar IA** en el
dashboard, o reinicia la API (`republish-outstanding-events-on-restart`).

### Publiqué y la web no cambia
Logs de la API: `No se pudo revalidar …`. Comprueba que `WEB_REVALIDATE_URL` apunte a la web **por la red interna**
y que `WEB_REVALIDATE_SECRET` = `REVALIDATE_SECRET`. En el peor caso la web se actualiza sola en ≤ 5 min.
Prueba manual:
```bash
curl -X POST -H "Authorization: Bearer $SECRET" -H 'Content-Type: application/json' \
  -d '{"tags":["posts","portfolio"]}' http://web:3000/api/revalidate
```

### Perdí el TOTP
Sin acceso al panel, desde el servidor:
```sql
UPDATE admin_users SET totp_enabled = false, totp_secret = NULL, failed_attempts = 0, locked_until = NULL;
```
El siguiente login vuelve a mostrar el QR. (Lo mismo si se cambia `APP_ENCRYPTION_KEY`.)

### Quiero recrear el administrador (otro e-mail o contraseña)
El arranque solo crea el admin si **no existe ninguno** (lo indica en el log). Para recrearlo:
```sql
DELETE FROM admin_users;
```
Reinicia la API con los nuevos `APP_ADMIN_EMAIL` / `APP_ADMIN_PASSWORD` y el primer login mostrará el QR.

### Cuenta bloqueada
Espera 15 min o `UPDATE admin_users SET failed_attempts = 0, locked_until = NULL;`.

### La API se reinicia por memoria (OOMKilled)
Sube `mem_limit` a 1 GB; el heap se ajusta solo (`MaxRAMPercentage=75`). Revisa antes si hay un pico de chat.

## Apagar o encender la IA

`AI_ENABLED=false` en la API y reiniciarla. No hay que recompilar la web: se entera por `/api/v1/public/site` en unos 5 minutos.

| Parte | Con `false` |
|---|---|
| Google | No se crea ningún cliente: nada sale hacia fuera y `GEMINI_API_KEY` se puede borrar |
| Chat | Responde 404 y la web deja de ofrecerlo (botón, portada, ⌘K, terminal, 404, blog vacío) |
| Textos por defecto y aviso de privacidad | Dejan de mencionarlo. **Lo que escribiste tú no cambia**: revisa Contacto, SEO y tus proyectos |
| Traducciones hechas | Se conservan y se siguen mostrando |
| Textos nuevos o editados | Salen en español hasta que escribas el inglés en *Panel › Inglés*, también las recomendaciones |
| Artículos | «Escribir en inglés» abre el editor con el original en español al lado |
| Índice del asistente | Se vacía al arrancar, para no citar después algo retirado |

Al volver a `true` (con la clave), el índice se reconstruye solo al arrancar y *Panel › Inglés* vuelve a traducir lo pendiente.
Otro valor (`no`, `0`…) impide arrancar, a propósito: mejor un error claro que creerla apagada.

## Backups

Script diario en el host (cron), fuera del repositorio:

- `pg_dump -Fc` de Postgres + copia del bucket de MinIO, comprimidos en `/backups`.
- Copia externa en Cloudflare R2 con `rclone` (verificada con `rclone check`). Retención: 7 días en el servidor, 30 en R2.
- Aviso a healthchecks.io si el backup no corre o falla.
- Prueba de restauración en un Postgres temporal (`probar-restauracion.sh`).

> El servidor aloja también otro proyecto con su propio Postgres y MinIO: selecciona **siempre** los contenedores por el UUID del stack (`docker ps --filter name=<uuid>`), nunca con `grep '^postgres-'`.

Restaurar: `pg_restore -U devfolio -d devfolio --clean --if-exists devfolio-AAAA-MM-DD.dump`.
Los embeddings no necesitan backup estricto: se regeneran con *Reindexar IA*.

## Monitorización externa

UptimeRobot (cada 5 min): `https://evervc.dev/es`, `https://api.evervc.dev/actuator/health` (palabra clave `"UP"`) y `https://media.evervc.dev/minio/health/live`. Tras un tag es normal un *Down/Up* de 1–2 minutos.

## Cabeceras de seguridad

| Cabecera | Web | API |
|---|---|---|
| `Strict-Transport-Security` | `max-age=31536000` (solo en producción) | `max-age=31536000` (siempre: detrás del túnel la petición llega como http) |
| CSP | `Content-Security-Policy-Report-Only` → cambiar `CSP_MODE` a `"enforce"` en `apps/web/next.config.ts` cuando la consola no muestre avisos | `default-src 'none'; frame-ancestors 'none'` |

Si la CSP bloquea algo legítimo (un widget nuevo, imágenes de otro origen), añade el origen a la directiva correspondiente en `next.config.ts`.

## Rotación de secretos

| Secreto | Efecto de rotarlo |
|---|---|
| `APP_JWT_SECRET` | Cierra todas las sesiones |
| `APP_ENCRYPTION_KEY` | Invalida el TOTP → re-enrolar (ver arriba) |
| `APP_HASH_SALT` | Las vistas del día pueden contarse dos veces |
| `WEB_REVALIDATE_SECRET` | Cambiar en API y web a la vez |
| `GEMINI_API_KEY` | Ninguno |

### `404 NOT_FOUND … model … is no longer available`
Google retira modelos. Cambia `GEMINI_CHAT_MODEL` (o `GEMINI_EMBEDDING_MODEL`) al que indique el mensaje de error y
reinicia la API. Si cambias el modelo de **embeddings**, pulsa después *Reindexar IA*: los vectores de modelos
distintos no son comparables.

### Las imágenes no cargan (`/_next/image` responde 400)
Mira el log de Next. `hostname resolved to private IP` significa que el host de la imagen resuelve a una IP privada
y Next 16 lo bloquea (protección SSRF). En local se permite (`dangerouslyAllowLocalIP` solo en desarrollo). En
producción, `media.evervc.dev` debe resolver a Cloudflare (registro con proxy activado), nunca a una IP interna.
`"url" parameter is not allowed` sin ese mensaje: el host no está en `images.remotePatterns` (revisa `NEXT_PUBLIC_MEDIA_HOST`).

## Entrar al panel en local sin el código 2FA

Arranca la API con `APP_MFA_REQUIRED=false` (y `APP_COOKIE_SECURE=false`): el login pide solo correo y contraseña,
y el log muestra `2FA DESACTIVADO`. En producción no es posible: si `APP_COOKIE_SECURE=true`, la API no arranca.

Si con el 2FA activo tu app de autenticación da "código inválido", revisa que `APP_ENCRYPTION_KEY` sea la misma con la
que se enroló: el secreto TOTP se guarda cifrado con esa clave.
