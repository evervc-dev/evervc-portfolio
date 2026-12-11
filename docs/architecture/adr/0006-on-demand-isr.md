# ADR-0006 · ISR bajo demanda por tags, disparado por eventos

**Estado:** Aceptado · 2026-12

## Contexto
El contenido cambia poco (decenas de veces al mes) y se lee mucho. Renderizar en cada petición castiga al servidor;
SSG puro obliga a reconstruir al publicar.

## Decisión
- Cada `fetch` del servidor Next declara *tags* (`posts`, `post:es:mi-slug`, `portfolio`, `projects`…).
- Las páginas se cachean (revalidación de seguridad cada 5 min) y la API **invalida exactamente los tags afectados**:
  el módulo `revalidation` escucha `PostPublished`, `PortfolioChanged`, etc. y llama a `POST /api/revalidate`
  con un secreto *bearer* comparado en tiempo constante.
- Las páginas de detalle usan `generateStaticParams() → []`: nada se prerenderiza en el build (la API puede no existir
  aún en CI), cada página se genera en su primera visita.

## Consecuencias
- ✅ HTML servido desde caché en ~5 ms; la API casi no recibe tráfico de lectura.
- ✅ Publicar se refleja en segundos sin rebuild.
- ✅ Si la API cae, la web sigue sirviendo la última versión cacheada.
- ⚠️ El cliente HTTP de la API fuerza **HTTP/1.1**: el `HttpClient` de Java intenta *upgrade* h2c en `http://` y el
  servidor de Next lo corta (bug encontrado en la prueba E2E local).
