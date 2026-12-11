# Módulo `shared` (abierto)

Kernel técnico usable por todos los módulos. **No contiene reglas de negocio** — si algo aquí empieza a saber qué es
un "artículo", pertenece a otro módulo.

| Componente | Para qué | Pruebas |
|---|---|---|
| `AppProperties` | Configuración tipada e inmutable (`app.*`) | arranque |
| `web/GlobalExceptionHandler` | Errores como RFC 9457 `ProblemDetail`; excepciones `NotFound` (404), `Conflict` (409), `BadRequest` (400), `TooManyRequests` (429) | `ApiFlowIT` |
| `security/SecretCipher` | AES-256-GCM con IV aleatorio para secretos en reposo | `SecurityUtilsTest` |
| `security/VisitorHasher` | Hash diario anónimo del visitante; IP real desde `CF-Connecting-IP` | `SecurityUtilsTest` |
| `text/Slugs`, `text/ReadingTime` | Slugs y tiempo de lectura | `TextUtilsTest` |
| `events/ReindexRequested` | Evento que pide reindexar todo sin crear ciclos `ai ↔ blog/portfolio` | — |
