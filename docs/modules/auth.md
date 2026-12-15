# Módulo `auth`

Autenticación del único administrador: contraseña + TOTP obligatorio, sesión en cookie, protección contra fuerza
bruta y CSRF. Decisión de diseño: [ADR-0005](../architecture/adr/0005-cookie-jwt-totp.md).

**Paquete:** `com.evervc.devfolio.auth` · **API pública del módulo:** evento `LoginAttempted`

## Requisitos funcionales

| ID | Requisito | Verificado por |
|---|---|---|
| AUTH-FR-01 | El admin se crea al arrancar desde `APP_ADMIN_EMAIL` / `APP_ADMIN_PASSWORD` si no existe (contraseña ≥ 12 caracteres) | `AdminBootstrap`, `ApiFlowIT` |
| AUTH-FR-02 | Login en dos pasos: contraseña → *challenge* de 5 min → código TOTP de 6 dígitos | `ApiFlowIT#firstLoginEnrollsTotpAndSetsHttpOnlyCookie` |
| AUTH-FR-03 | En el primer login se enrola TOTP: la API devuelve el secreto y la URI `otpauth://` para el QR | `ApiFlowIT` paso 2 |
| AUTH-FR-04 | Logout borra la cookie; `/me` devuelve el usuario de la sesión | — (manual) |
| AUTH-FR-05 | Cada intento (éxito/fallo, etapa, motivo, hash anónimo del visitante) se publica como `LoginAttempted` para auditoría | `ApiFlowIT#dashboardAggregatesAuditTrail` |

## Requisitos no funcionales

| ID | Requisito | Mecanismo / prueba |
|---|---|---|
| AUTH-NFR-01 | El token de sesión no es legible desde JS | Cookie `HttpOnly; Secure; SameSite=Strict` · `ApiFlowIT` paso 2 |
| AUTH-NFR-02 | Un challenge MFA no sirve como sesión | claim `typ` · `JwtAndTotpTest#mfaChallengeCannotBeUsedAsSession` |
| AUTH-NFR-03 | Mensaje y tiempo idénticos para e-mail inexistente y contraseña incorrecta | hash señuelo BCrypt · `ApiFlowIT#wrongPasswordIsRejectedWithGenericMessage` |
| AUTH-NFR-09 | El 2FA solo puede desactivarse en local (`APP_MFA_REQUIRED=false`); con cookies `Secure` la API no arranca | `MfaPolicyTest` |
| AUTH-NFR-04 | Bloqueo de 15 min tras 5 fallos (contraseña o TOTP) | `AdminUser.registerFailure` |
| AUTH-NFR-05 | Máx. 10 peticiones/min por IP a `/api/v1/auth/**` | `LoginRateLimitFilter` (429) |
| AUTH-NFR-06 | Mutaciones admin exigen `X-Evervc-Admin: 1` | `ApiFlowIT#adminMutationsRequireAntiCsrfHeader` |
| AUTH-NFR-07 | Secreto TOTP cifrado en reposo (AES-256-GCM, IV aleatorio) | `SecurityUtilsTest#cipherRoundTripUsesRandomIv`, `#tamperedCiphertextIsRejected` |
| AUTH-NFR-08 | TOTP tolera ±1 ventana de 30 s; rechaza formatos inválidos | `JwtAndTotpTest#totpAcceptsCurrentCodeAndRejectsMalformed` |

## API

| Método | Ruta | Cuerpo → Respuesta |
|---|---|---|
| POST | `/api/v1/auth/login` | `{email, password}` → `{step: TOTP \| TOTP_SETUP, challenge, secret?, otpauthUri?}` · en local sin 2FA: `{step: DONE}` + cookie · 401 genérico |
| POST | `/api/v1/auth/totp` | `{challenge, code}` → 200 + `Set-Cookie: evervc_session=…` · 401 |
| POST | `/api/v1/auth/logout` | → 204, cookie expirada |
| GET | `/api/v1/auth/me` | → `{email}` · 401 |

```mermaid
stateDiagram-v2
  [*] --> Password
  Password --> Rejected: credenciales inválidas / bloqueado
  Password --> TotpSetup: primer login
  Password --> Totp: TOTP ya enrolado
  TotpSetup --> Session: código válido (activa TOTP)
  Totp --> Session: código válido
  Totp --> Rejected: código inválido (cuenta fallo)
  Session --> [*]: logout / expira (8 h)
```

## Datos

`admin_users` (V2): `email` único, `password_hash` (`{bcrypt}`), `totp_secret` (cifrado), `totp_enabled`,
`failed_attempts`, `locked_until`, `last_login_at`.

## Configuración

`APP_JWT_SECRET` (≥ 32 bytes), `APP_ENCRYPTION_KEY`, `APP_ADMIN_EMAIL`, `APP_ADMIN_PASSWORD`, `APP_COOKIE_SECURE`, `APP_MFA_REQUIRED` (solo local)
(solo `false` en local por HTTP), `APP_CORS_ORIGINS`. Ver [variables](../operations/environment.md).

## Riesgos y pendientes
- Recuperación si se pierde el dispositivo TOTP: procedimiento en el [runbook](../operations/runbook.md#perdí-el-totp).
- Passkeys como alternativa (roadmap 0.2.0).
