# ADR-0007 · Rate limiting en memoria con Bucket4j

**Estado:** Aceptado · 2026-12

## Contexto
El chat cuesta dinero por petición y el login es objetivo de fuerza bruta. Redis sería lo habitual, pero añade un
servicio y RAM.

## Decisión
- **Bucket4j** con `ConcurrentHashMap` de cubos por clave (hash del visitante o IP), purgado periódicamente.
- Límites: chat `AI_CHAT_PER_MINUTE` / `AI_CHAT_PER_DAY` por visitante + **tope global diario** (protege la factura);
  login 10/min por IP.

## Consecuencias
- ✅ Cero infraestructura extra, latencia nula.
- ⚠️ Los contadores se reinician con la API y no se comparten entre réplicas. Con una réplica es correcto.
- 🔁 Para escalar horizontalmente: `bucket4j-postgresql` sobre la misma BD, cambiando la fábrica de cubos.
