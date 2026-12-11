# ADR-0005 · JWT en cookie HttpOnly + TOTP obligatorio + cabecera anti-CSRF

**Estado:** Aceptado · 2026-12

## Contexto
Un único administrador, pero el panel controla todo el contenido público: comprometerlo es desfigurar el sitio.

## Decisión
1. **Contraseña** (BCrypt) → si es correcta, un *challenge* JWT de 5 min con `typ=mfa` (no sirve como sesión).
2. **TOTP** (RFC 6238, 30 s) obligatorio. En el primer login se enrola mostrando un QR. El secreto se guarda
   **cifrado con AES-256-GCM** (`APP_ENCRYPTION_KEY`).
3. Sesión: JWT HS256 en cookie `evervc_session` **HttpOnly, Secure, SameSite=Strict**, `Path=/`.
4. **Anti-CSRF**: toda mutación bajo `/api/v1/admin/**` exige la cabecera `X-Evervc-Admin: 1`. Un formulario
   cruzado no puede añadir cabeceras y un `fetch` cruzado la dispara a preflight, que CORS rechaza.
5. **Fuerza bruta**: 10 intentos/min por IP en `/auth/**` y bloqueo de la cuenta 15 min tras 5 fallos. Respuesta
   idéntica y tiempo constante (hash señuelo) para no revelar si el e-mail existe.

## Consecuencias
- ✅ El token nunca es accesible desde JavaScript (XSS no lo roba).
- ✅ Defensa en profundidad contra CSRF: SameSite + cabecera + CORS.
- ⚠️ La API y la web deben compartir sitio registrable (`*.evervc.dev`) para que `SameSite=Strict` funcione.
- 🔜 Passkeys (WebAuthn) como alternativa a TOTP en 0.2.0.
