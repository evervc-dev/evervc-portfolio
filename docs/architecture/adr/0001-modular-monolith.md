# ADR-0001 · Monolito modular con Spring Modulith

**Estado:** Aceptado · 2026-12

## Contexto
Un único desarrollador, un servidor compartido (i5 3.ª gen, 12 GB) y un dominio con 6–8 áreas claras. Se pide una
arquitectura *escalable*. Microservicios multiplicarían JVMs (~250 MB cada una), despliegues, observabilidad y
consistencia distribuida sin un beneficio real a esta escala.

## Decisión
- Una aplicación Spring Boot dividida en **módulos de aplicación** (`auth`, `portfolio`, `blog`, `ai`, `media`,
  `analytics`, `revalidation`) más un kernel `shared` abierto.
- **Spring Modulith** verifica en cada build que no haya ciclos ni accesos a paquetes internos (`ModularityTest`).
- La comunicación entre módulos con efectos secundarios va por **eventos de dominio** con
  `@ApplicationModuleListener` (asíncrono, tras el commit) y **registro JDBC de publicaciones**: si un listener
  falla, el evento queda pendiente y se reintenta.
- Dentro de cada módulo, **hexagonal pragmático**: `domain` / `application` / `web` / `infrastructure` solo cuando hay
  un adaptador real que aislar.

## Consecuencias
- ✅ Un despliegue, una JVM, transacciones locales, refactors con el IDE.
- ✅ Fronteras **comprobadas**, no solo dibujadas: extraer `ai` como servicio es cambiar el transporte de eventos.
- ✅ Diagramas generados del código real (`docs/architecture/generated`).
- ⚠️ Disciplina: los eventos deben ser *records* inmutables y estables; romper uno es un cambio de API.
- ⚠️ Escala vertical primero; la horizontal exige mover el rate limiting a la BD ([ADR-0007](0007-in-memory-rate-limiting.md)).

## Alternativas descartadas
- **Microservicios**: coste operativo y de memoria desproporcionado.
- **Capas clásicas (controller/service/repository globales)**: acoplamiento accidental entre funcionalidades; el
  `detalles.md` ya pedía *package-by-feature*.
