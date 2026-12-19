# Módulo `contact`

Formulario de contacto de la portada. Los mensajes llegan a la **Bandeja** del panel (con contador en el menú).

**Paquete:** `com.evervc.devfolio.contact`

## Requisitos funcionales

| ID | Requisito | Verificado por |
|---|---|---|
| CONT-FR-01 | Cualquiera envía nombre, correo, motivo (empleo, freelance, colaboración, otro) y mensaje | `ApiFlowIT#contactMessagesReachTheInbox` |
| CONT-FR-02 | El dueño lista los mensajes, los marca como leídos o no leídos y los elimina | `ApiFlowIT` · `app/admin/inbox` |
| CONT-FR-03 | Un bot que rellena el campo trampa (`website`) recibe 202 pero no se guarda nada | `ApiFlowIT` |

## Requisitos no funcionales
- CONT-NFR-01 · Anti-abuso: Turnstile (`X-Turnstile-Token`), 3 mensajes por hora y visitante y 50 al día en total (`RateLimiter`, en memoria).
- CONT-NFR-02 · Minimización: no se guarda IP ni navegador; los mensajes se borran solos al cumplir un año (`ContactService#purge`, 03:40 UTC).

## API

| Método | Ruta | Notas |
|---|---|---|
| POST | `/api/v1/public/contact` | 202; 422 con errores por campo; 429 al pasar el límite |
| GET | `/api/v1/admin/contact` | Más recientes primero |
| GET | `/api/v1/admin/contact/unread` | `{ "unread": n }` |
| PUT | `/api/v1/admin/contact/{id}/read` | `{ "read": true|false }` |
| DELETE | `/api/v1/admin/contact/{id}` | |
